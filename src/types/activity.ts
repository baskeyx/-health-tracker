export { CONFIDENCE_SCORES } from './shared';
import type { ConfidenceScore } from './shared';
export type { ConfidenceScore };

export const ACTIVITY_CATEGORIES = [
  'strength',
  'cardio',
  'swim',
  'mobility',
] as const;

export const SET_SIDES = ['left', 'right', 'both', 'each'] as const;

export const ACTIVITY_PURPOSES = [
  'warm_up',
  'main',
  'cool_down',
  'recovery',
  'rehab',
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];
export type SetSide = (typeof SET_SIDES)[number];
export type ActivityPurpose = (typeof ACTIVITY_PURPOSES)[number];

export type StrengthSet = {
  reps: number;
  weightKg?: number | null;
  side?: SetSide;
  level?: number | null;
  incline?: number | null;
};

export type MobilitySet = {
  reps?: number | null;
  durationSeconds?: number | null;
  side?: SetSide;
};

export type CardioSegment = {
  distanceM?: number | null;
  durationSeconds?: number | null;
  speedKmh?: number | null;
};

export type ActivityConfidence = {
  score: ConfidenceScore;
  comment?: string;
};

export type ActivityEval = {
  type: string;
  evalConfidence: ConfidenceScore;
  evalComment: string;
};

export type ActivityLog = {
  type: string;
  category: ActivityCategory;
  purpose?: ActivityPurpose | null;
  durationSeconds?: number | null;
  distanceM?: number | null;
  notes?: string | null;
  sets?: StrengthSet[] | MobilitySet[];
  segments?: CardioSegment[];
  confidence?: ActivityConfidence;
  eval?: ActivityEval;
};

export type Workout = {
  date: Date;
  activities: ActivityLog[];
  notes?: string | null;
};
