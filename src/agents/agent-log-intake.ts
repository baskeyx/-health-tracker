import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import * as readline from 'readline';
import * as dotenv from 'dotenv';
import { z } from 'zod';
import { INTAKE_TYPES, INTAKE_CATEGORIES, INTAKE_SOURCES, CONFIDENCE_SCORES } from '../types/intake';
import { connect } from '../db';
import { IntakeModel } from '../models/intake';

dotenv.config();

// Zod doesn't accept readonly arrays directly — this casts safely
function zodEnum<T extends string>(arr: readonly T[]) {
  return z.enum(arr as [T, ...T[]]);
}

// ── Extraction schemas ──────────────────────────────────────────────────────

const NutritionSchema = z.object({
  caloriesKcal: z.number(),
  proteinG: z.number(),
  carbsG: z.number(),
  fatG: z.number(),
  saturatedFatG: z.number().optional(),
  fibreG: z.number().optional(),
  sugarG: z.number().optional(),
  saltG: z.number().optional(),
  alcoholUnits: z.number().optional(),
});

const ExtractionConfidenceSchema = z.object({
  score: zodEnum(CONFIDENCE_SCORES),
  comment: z
    .string()
    .optional()
    .describe('Required when score is medium or low — explain what is uncertain'),
});

const IntakeItemSchema = z.object({
  name: z.string(),
  brand: z.string().optional(),
  category: zodEnum(INTAKE_CATEGORIES),
  quantityG: z.number().optional(),
  quantityMl: z.number().optional(),
  servingDescription: z.string().optional(),
  nutrition: NutritionSchema,
  source: zodEnum(INTAKE_SOURCES),
  confidence: ExtractionConfidenceSchema,
});

const IntakeOutputSchema = z.object({
  type: zodEnum(INTAKE_TYPES),
  title: z.string().optional(),
  items: z.array(IntakeItemSchema),
  notes: z.string().optional(),
});

type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

// ── Eval schemas ────────────────────────────────────────────────────────────

const ItemEvalSchema = z.object({
  name: z.string().describe('Must match the item name from the extraction'),
  evalConfidence: zodEnum(CONFIDENCE_SCORES)
    .describe(
      'How accurately do the extracted values represent this item? high = values look correct, medium = plausible but uncertain, low = values seem off or implausible',
    ),
  evalComment: z
    .string()
    .describe('Always required — explain your assessment and flag any specific concerns'),
});

const EvalOutputSchema = z.object({
  items: z.array(ItemEvalSchema),
});

// ── Merged output type ──────────────────────────────────────────────────────

type EvaluatedIntakeItem = z.infer<typeof IntakeItemSchema> & {
  eval: z.infer<typeof ItemEvalSchema>;
};

type EvaluatedIntake = Omit<IntakeOutput, 'items'> & { items: EvaluatedIntakeItem[] };

// ── Helpers ─────────────────────────────────────────────────────────────────

async function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function getInput(): Promise<string> {
  const args = process.argv.slice(2).join(' ').trim();
  if (args) return args;
  return prompt('What did you eat/drink? ');
}

async function getDate(): Promise<Date> {
  const answer = await prompt('Date (YYYY-MM-DD, leave empty for today): ');
  if (!answer) return new Date();
  const parsed = new Date(answer);
  if (isNaN(parsed.getTime())) {
    console.error(`Invalid date "${answer}" — defaulting to today.`);
    return new Date();
  }
  return parsed;
}

async function pushToMongo(evaluated: EvaluatedIntake, date: Date) {
  await connect();
  await IntakeModel.create({ ...evaluated, date });
  console.log('Saved to MongoDB.');
}

// ── Agent ───────────────────────────────────────────────────────────────────

async function logIntake() {
  const userInput = await getInput();
  if (!userInput) {
    console.error('Please describe what you ate.');
    process.exit(1);
  }

  const client = new Anthropic();

  // Step 1: Extract nutritional data
  process.stderr.write('Extracting nutritional data...\n');

  const extractionResponse = await client.messages.parse({
    model: 'claude-opus-4-8',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `You are a nutrition expert. The user has described a meal or drink. Break it down into individual items and estimate the nutritional values for each.

Score confidence per item:
- "high": branded/packaged product with known nutrition info, or a fully standardised item where portion size is fixed and variability is minimal (e.g. a can of Coke, a medium banana)
- "medium": item where the type is clear and portion size is either stated or genuinely standardised, but values are estimated rather than from a label (e.g. "2 scrambled eggs", "200g chicken breast")
- "low": anything where the cut, preparation method, or portion size is unspecified and values could vary significantly — this includes generic descriptions like "steak", "chips", "a curry", "pasta", or any meal where you'd need more detail to estimate accurately

Err on the side of "low" over "medium" when in doubt. Always include a comment when score is "medium" or "low", explaining what is unspecified or uncertain.

User intake: ${userInput}`,
      },
    ],
    output_config: {
      format: zodOutputFormat(IntakeOutputSchema),
    },
  });

  const extracted = extractionResponse.parsed_output;
  if (!extracted) {
    console.error('Failed to parse nutritional data.');
    process.exit(1);
  }

  // Step 2: Evaluate the extraction — fresh context, no memory of step 1
  process.stderr.write('Evaluating accuracy...\n\n');

  const evalResponse = await client.messages.parse({
    model: 'claude-opus-4-8',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: `You are a nutrition fact-checker. A user described what they ate and an extraction model produced the nutritional values below. Your job is to assess whether those values are trustworthy — judged against the user's original description, not against the assumptions the extractor made.

This distinction matters: if the user said "steak" and the extractor assumed "8oz sirloin", the eval confidence should be low — because that assumption could easily be wrong. Do not reward the extractor for producing internally consistent values if those values rest on invented details.

For each item, ask:
- Did the user's description provide enough detail (cut, portion size, preparation method) to support the specific values extracted?
- Did the extractor invent details (e.g. assumed a weight, a cut, a cooking method) that weren't stated? If so, mark low.
- Are any values implausible or inconsistent even given the extractor's assumptions?

Set evalConfidence to:
- "high": the user's description was specific enough to verify the values, and they look correct
- "medium": the user gave partial detail (e.g. stated a portion size but not preparation method) and values are plausible within that
- "low": the extractor had to assume key details (cut of meat, portion size, cooking method) that the user didn't provide — the values may be reasonable for the assumption made, but we can't know if that assumption is right

Err on the side of "low" over "medium". Always write an evalComment explaining your reasoning.

User's original description: "${userInput}"

Extracted data:
${JSON.stringify(extracted, null, 2)}`,
      },
    ],
    output_config: {
      format: zodOutputFormat(EvalOutputSchema),
    },
  });

  const evalResult = evalResponse.parsed_output;
  if (!evalResult) {
    console.error('Failed to parse eval.');
    process.exit(1);
  }

  // Merge: pair by index (both calls received the same item list in order)
  const evaluated: EvaluatedIntake = {
    ...extracted,
    items: extracted.items.map((item, i) => ({
      ...item,
      eval: evalResult.items[i] ?? {
        name: item.name,
        evalConfidence: 'low' as const,
        evalComment: 'Eval result missing for this item.',
      },
    })),
  };

  console.log(JSON.stringify(evaluated, null, 2));
  console.log();

  // Step 3: Date + push decision
  const date = await getDate();
  const allPassed = evaluated.items.every((item) => item.eval.evalConfidence === 'high');

  if (allPassed) {
    await pushToMongo(evaluated, date);
  } else {
    const failed = evaluated.items.filter((item) => item.eval.evalConfidence !== 'high');
    console.log(`Eval did not pass for ${failed.length} item(s):`);
    for (const item of failed) {
      console.log(`  • ${item.name} [${item.eval.evalConfidence}]: ${item.eval.evalComment}`);
    }
    console.log();
    const answer = await prompt('Push to MongoDB anyway? (y/N) ');
    if (answer.toLowerCase() === 'y') {
      await pushToMongo(evaluated, date);
    } else {
      console.log('Not saved.');
    }
  }

  process.exit(0);
}

logIntake().catch((err) => {
  console.error(err);
  process.exit(1);
});
