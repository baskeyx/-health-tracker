import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import * as readline from 'readline';
import * as dotenv from 'dotenv';
import { z } from 'zod';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_PURPOSES,
  SET_SIDES,
  CONFIDENCE_SCORES,
} from '../types/activity';
import { connect } from '../db';
import { WorkoutModel } from '../models/activity';

dotenv.config();

function zodEnum<T extends string>(arr: readonly T[]) {
  return z.enum(arr as [T, ...T[]]);
}

// ── Shared sub-schemas ──────────────────────────────────────────────────────

// Combined set schema mirrors the Mongoose approach — covers both StrengthSet and MobilitySet
const SetSchema = z.object({
  reps: z.number().nullable().optional(),
  weightKg: z.number().nullable().optional(),
  side: zodEnum(SET_SIDES).optional(),
  level: z.number().nullable().optional(),
  incline: z.number().nullable().optional(),
  durationSeconds: z.number().nullable().optional(),
});

const CardioSegmentSchema = z.object({
  distanceM: z.number().nullable().optional(),
  durationSeconds: z.number().nullable().optional(),
  speedKmh: z.number().nullable().optional(),
});

// ── Extraction schemas ──────────────────────────────────────────────────────

const ExtractionConfidenceSchema = z.object({
  score: zodEnum(CONFIDENCE_SCORES),
  comment: z
    .string()
    .optional()
    .describe('Required when score is medium or low — explain what is unspecified or assumed'),
});

const ActivityLogSchema = z.object({
  type: z.string().describe('Exercise name, e.g. "Squat", "Bench Press", "5k Run"'),
  category: zodEnum(ACTIVITY_CATEGORIES),
  purpose: zodEnum(ACTIVITY_PURPOSES).nullable().optional(),
  durationSeconds: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
  sets: z.array(SetSchema).optional().describe('Use for strength and mobility exercises'),
  segments: z.array(CardioSegmentSchema).optional().describe('Use for cardio and swim'),
  confidence: ExtractionConfidenceSchema,
  // distanceM is a virtual computed from segments — omit here
});

const WorkoutOutputSchema = z.object({
  activities: z.array(ActivityLogSchema),
  notes: z.string().nullable().optional(),
});

type WorkoutOutput = z.infer<typeof WorkoutOutputSchema>;

// ── Eval schemas ────────────────────────────────────────────────────────────

const ActivityEvalSchema = z.object({
  type: z.string().describe('Must match the activity type from the extraction'),
  evalConfidence: zodEnum(CONFIDENCE_SCORES),
  evalComment: z.string().describe('Always required — explain your assessment'),
});

const WorkoutEvalSchema = z.object({
  activities: z.array(ActivityEvalSchema),
});

// ── Correction schemas ──────────────────────────────────────────────────────

const CorrectedActivitySchema = z.object({
  type: z.string(),
  isParsingError: z
    .boolean()
    .describe(
      'True only for clear mechanical errors directly contradicted by the source notes (e.g. 302 when notes say 30s). False for ambiguities or genuinely missing information.',
    ),
  change: z
    .string()
    .optional()
    .describe('Required when isParsingError is true — describe what was corrected and why'),
  sets: z.array(SetSchema).optional(),
  segments: z.array(CardioSegmentSchema).optional(),
  durationSeconds: z.number().nullable().optional(),
});

const WorkoutCorrectionSchema = z.object({
  activities: z.array(CorrectedActivitySchema),
});

// ── Merged output type ──────────────────────────────────────────────────────

type EvaluatedActivity = z.infer<typeof ActivityLogSchema> & {
  eval: z.infer<typeof ActivityEvalSchema>;
};

type EvaluatedWorkout = Omit<WorkoutOutput, 'activities'> & {
  activities: EvaluatedActivity[];
};

// ── Input ───────────────────────────────────────────────────────────────────

async function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function getWorkoutInput(): Promise<string> {
  const args = process.argv.slice(2).join(' ').trim();
  if (args) return args;

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  process.stderr.write('Paste your workout notes (press Enter on an empty line when done):\n\n');

  const lines: string[] = [];
  return new Promise((resolve) => {
    rl.on('line', (line) => {
      if (line === '' && lines.length > 0) {
        rl.close();
        resolve(lines.join('\n'));
      } else {
        lines.push(line);
      }
    });
    rl.on('close', () => resolve(lines.join('\n').trim()));
  });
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

async function pushToMongo(evaluated: EvaluatedWorkout, date: Date) {
  await WorkoutModel.create({ ...evaluated, date });
  console.log('Saved to MongoDB.');
}

// ── Agent ───────────────────────────────────────────────────────────────────

async function logActivity() {
  const workoutInput = await getWorkoutInput();
  if (!workoutInput) {
    console.error('Please provide your workout notes.');
    process.exit(1);
  }

  await connect();
  const existingTypes = await WorkoutModel.distinct('activities.type') as string[];

  const client = new Anthropic();

  // Step 1: Extract structured workout data
  process.stderr.write('\nExtracting workout data...\n');

  const extractionResponse = await client.messages.parse({
    model: 'claude-opus-4-8',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `You are a fitness coach parsing handwritten workout notes into structured data. Extract each exercise as a separate activity.

Notation conventions:
- "5x5 @ 100kg" = 5 sets of 5 reps at 100kg
- "3x8-10" = 3 sets of 8 to 10 reps (use the midpoint or the stated reps)
- "3x12 each side" = sets with side: "each"
- Cardio/swim: use segments with distanceM and/or durationSeconds
- Stretches and cool-down work: category "mobility"
- Bilateral mobility exercises ("30 seconds each leg", "2x30s each side"): record as a SINGLE set with side: "each" — never split into two separate sets

Categories:
- "strength": weighted or bodyweight resistance exercises
- "cardio": running, cycling, rowing etc.
- "swim": swimming
- "mobility": stretching, yoga, foam rolling, cool-down work

Score confidence per activity:
- "high": sets, reps, weights/distances/times all explicitly stated in the notes
- "medium": exercise clearly identified and some data given, but key details inferred (e.g. reps stated but no weight, or distance without time)
- "low": vague description with little data ("did some chest work", "went for a jog"), or exercise type is ambiguous

Err on the side of "low" over "medium" when key details are missing. Always include a comment for medium or low.

${existingTypes.length > 0 ? `Previously logged exercise types — use these exact names if the exercise matches:\n${existingTypes.map((t) => `- ${t}`).join('\n')}\n\n` : ''}Workout notes:
${workoutInput}`,
      },
    ],
    output_config: {
      format: zodOutputFormat(WorkoutOutputSchema),
    },
  });

  const extracted = extractionResponse.parsed_output;
  if (!extracted) {
    console.error('Failed to parse workout data.');
    process.exit(1);
  }

  // Step 2: Evaluate the extraction — fresh context
  process.stderr.write('Evaluating accuracy...\n');

  const evalResponse = await client.messages.parse({
    model: 'claude-opus-4-8',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: `You are a fitness data reviewer. A user wrote workout notes and an extraction model structured them. Assess whether each activity was parsed correctly — judged against the original notes, not the extractor's assumptions.

For each activity, ask:
- Did the original notes explicitly state the sets, reps, weight, distance, or time? If the extractor filled in details not mentioned, mark low.
- Is the exercise name, category, and structure (sets vs segments) appropriate for what was described?
- Are any values implausible for the exercise type?

Set evalConfidence to:
- "high": the notes were specific enough to verify the extracted values, and they look correct
- "medium": notes gave partial detail and the extraction is plausible within that
- "low": the extractor assumed key details not present in the notes, or something looks wrong

Err on the side of "low" over "medium". Always write an evalComment.

Original notes:
${workoutInput}

Extracted data:
${JSON.stringify(extracted, null, 2)}`,
      },
    ],
    output_config: {
      format: zodOutputFormat(WorkoutEvalSchema),
    },
  });

  const evalResult = evalResponse.parsed_output;
  if (!evalResult) {
    console.error('Failed to parse eval.');
    process.exit(1);
  }

  // Merge extraction + eval by index
  let evaluated: EvaluatedWorkout = {
    ...extracted,
    activities: extracted.activities.map((activity, i) => ({
      ...activity,
      eval: evalResult.activities[i] ?? {
        type: activity.type,
        evalConfidence: 'low' as const,
        evalComment: 'Eval result missing for this activity.',
      },
    })),
  };

  // Step 3: Auto-correct clear parsing errors flagged by the eval
  const lowConfidenceActivities = evaluated.activities.filter(
    (a) => a.eval.evalConfidence === 'low',
  );

  if (lowConfidenceActivities.length > 0) {
    process.stderr.write('Checking for parsing errors to auto-correct...\n');

    const correctionResponse = await client.messages.parse({
      model: 'claude-opus-4-8',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: `You are correcting parsing errors in workout data. Review the flagged activities below and fix only clear mechanical errors that are directly contradicted by the source notes.

A parsing error is something like: a value of 302 when the notes say "30 seconds", or a rep count of 55 when the notes say "5x5". These are typos or parsing artefacts — the correct value is unambiguous from the notes.

Do NOT treat the following as parsing errors:
- Missing information (no weight given, vague descriptions)
- Judgment calls the extractor made about ambiguous input
- Anything where the "correct" value isn't clearly stated in the notes

For each flagged activity, set isParsingError: true only if there is a clear mechanical mistake with an unambiguous fix from the notes. Include the corrected sets/segments/durationSeconds. If it's just an ambiguity, set isParsingError: false and leave the data fields empty.

Original notes:
${workoutInput}

Flagged activities (low eval confidence):
${JSON.stringify(lowConfidenceActivities.map((a) => ({ activity: a, evalComment: a.eval.evalComment })), null, 2)}`,
        },
      ],
      output_config: {
        format: zodOutputFormat(WorkoutCorrectionSchema),
      },
    });

    const correctionResult = correctionResponse.parsed_output;
    if (correctionResult) {
      const corrections = correctionResult.activities.filter((c) => c.isParsingError);

      if (corrections.length > 0) {
        console.log(`Auto-corrected ${corrections.length} parsing error(s):`);
        for (const correction of corrections) {
          console.log(`  • ${correction.type}: ${correction.change}`);
        }
        console.log();

        // Apply corrections to the evaluated workout
        evaluated = {
          ...evaluated,
          activities: evaluated.activities.map((activity) => {
            const correction = corrections.find((c) => c.type === activity.type);
            if (!correction) return activity;
            return {
              ...activity,
              ...(correction.sets !== undefined && { sets: correction.sets }),
              ...(correction.segments !== undefined && { segments: correction.segments }),
              ...(correction.durationSeconds !== undefined && {
                durationSeconds: correction.durationSeconds,
              }),
            };
          }),
        };
      }
    }
  }

  console.log(JSON.stringify(evaluated, null, 2));
  console.log();

  // Step 4: Date + push decision
  const date = await getDate();
  const allPassed = evaluated.activities.every((a) => a.eval.evalConfidence === 'high');

  if (allPassed) {
    await pushToMongo(evaluated, date);
  } else {
    const failed = evaluated.activities.filter((a) => a.eval.evalConfidence !== 'high');
    console.log(`Eval did not pass for ${failed.length} activit${failed.length === 1 ? 'y' : 'ies'}:`);
    for (const activity of failed) {
      console.log(`  • ${activity.type} [${activity.eval.evalConfidence}]: ${activity.eval.evalComment}`);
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

logActivity().catch((err) => {
  console.error(err);
  process.exit(1);
});
