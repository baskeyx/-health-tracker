# Health Tracker

A personal health and fitness tracking application built with TypeScript and MongoDB. Records workout activity and nutrition intake, with AI agents for analysis and natural language logging.

## Stack

- **TypeScript** with `ts-node` for direct execution
- **MongoDB** via Mongoose
- **Anthropic Claude** (`claude-opus-4-8`) and **OpenAI** (`gpt-4o`) for AI features
- **Zod** for structured AI output validation
- **pnpm** as the package manager

## Setup

```bash
pnpm install
```

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | MongoDB connection string |
| `ANTHROPIC_API_KEY` | Required for Claude agents |
| `OPENAI_API_KEY` | Required for the OpenAI agent |

## Scripts

### Seed data

```bash
pnpm seed           # Push workout data to MongoDB
pnpm seed:intake    # Push nutrition data to MongoDB
```

### AI Agents

```bash
pnpm agent              # Claude: analyse recent workouts and nutrition
pnpm agent:openai       # OpenAI: same analysis via GPT-4o
pnpm agent:log-intake   # Log a meal in natural language (see below)
```

## Logging intake with AI

`agent:log-intake` takes a natural language description of what you ate and structures it into the intake schema using Claude. It runs two passes:

1. **Extraction** — breaks the description into individual items and estimates nutritional values, scoring confidence per item (`high` / `medium` / `low`)
2. **Eval** — a second independent Claude call reviews the extracted values against the original description and scores them again

If all items pass the eval with `high` confidence, the entry is saved to MongoDB automatically. Otherwise you're shown which items failed and why, and prompted to save anyway or discard.

```bash
# Inline input
pnpm agent:log-intake "2 scrambled eggs on sourdough toast with a black coffee"

# Interactive prompt
pnpm agent:log-intake
```

Example output per item:

```json
{
  "name": "Scrambled eggs",
  "nutrition": { "caloriesKcal": 180, "proteinG": 14, "carbsG": 1, "fatG": 13 },
  "confidence": { "score": "high" },
  "eval": {
    "evalConfidence": "high",
    "evalComment": "2 eggs with a small amount of butter — values are consistent and verifiable."
  }
}
```

Vague descriptions (e.g. "steak and chips" with no portion or cut specified) are scored `low` by both passes, flagging that the estimates rest on assumptions.

## Architecture

Two domains, each split across the same three-file pattern:

```
src/types/<domain>.ts    # TypeScript types and shared enum constants
src/models/<domain>.ts   # Mongoose schemas derived from the types
src/seed*.ts             # Typed seed scripts
```

**Shared enums** — enum values are declared once as `as const` arrays in the types file. The TypeScript union type and Mongoose `enum:` validator both derive from the same array, so there's a single place to add or change a value.

**Computed fields as virtuals** — values derivable from stored data (e.g. `totalNutrition` summed from intake items) are Mongoose virtuals, not stored fields. The TypeScript type includes them for consumers; the schema definition omits them.
