# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A personal health and fitness tracking application in TypeScript, backed by MongoDB via Mongoose. It records two domains: **activity** (workouts) and **intake** (nutrition). Currently there is no API or UI — data is defined in typed seed scripts and pushed to Mongo.

## Commands

- `pnpm install` — install dependencies (this project uses **pnpm**, not npm)
- `pnpm run seed` — push workout/activity data (`src/seed.ts`)
- `pnpm run seed:intake` — push nutrition data (`src/seed-intake.ts`)

Seed scripts run directly via `ts-node`. They require a `.env` file at the project root with `DATABASE_URL` set to a MongoDB connection string. `src/db.ts` throws if it is missing.

There is no build, lint, or test setup yet (the `test` script is a placeholder).

## Architecture

Each domain is split across three files following the same pattern:

- `src/types/<domain>.ts` — the source of truth for shapes and enums
- `src/models/<domain>.ts` — Mongoose schemas derived from the types
- `src/seed*.ts` — typed example data, executed to populate Mongo

### Two conventions that matter

**1. Shared enum constants.** Enum values are declared once in the types file as `as const` arrays (e.g. `ACTIVITY_CATEGORIES`, `INTAKE_CATEGORIES`, `SET_SIDES`). The TypeScript union type is derived with `(typeof ARR)[number]`, and the same array is passed to Mongoose's `enum:` validator. When adding or changing an allowed value, edit only the array in the types file — both the type and the schema update from it. Never re-type enum values as inline string literals in a schema.

**2. Derived fields are Mongoose virtuals, never stored.** Any value computable from other stored data is a virtual on the schema, not a column. Two cases exist:
- `ActivityLog.distanceM` — sum of `segments[].distanceM`
- `Intake.totalNutrition` — per-key sum of `items[].nutrition`

The pattern: keep the derived field on the TypeScript type (the frontend wants it), define it as a `schema.virtual(...).get()`, and enable `toJSON: { virtuals: true }` / `toObject: { virtuals: true }` so it serialises. The schema definition itself omits the field. Note the typing nuance: type the schema as the full type (`new Schema<Intake>`) even though the definition omits the virtual — Mongoose's schema definition is a partial of `T`, and typing it as `Omit<T, 'virtual'>` causes a `model<T>()` assignment error when the virtual field is required on `T`.

### Embedded vs referenced

Activities are embedded subdocuments inside `Workout.activities` (the same `activityLogSchema` instance is reused inline), and intake items are embedded in `Intake.items`. Sub-schemas use `{ _id: false }`. Arrays that may be absent default to `undefined` (not `[]`) so omitted data stays absent in the DB rather than becoming empty arrays.

### Set-type union

`ActivityLog.sets` is `StrengthSet[] | MobilitySet[]`. Mongoose can't express that union for an embedded array, so a single combined `setSchema` covers the fields of both types; TypeScript enforces which fields are valid per category at write time, and Mongoose stores whatever is provided. If strict DB-level validation per subtype is ever needed, the proper tool is Mongoose discriminators.
