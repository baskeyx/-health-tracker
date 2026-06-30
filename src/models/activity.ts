import { Schema, model } from 'mongoose';
import { ACTIVITY_CATEGORIES, SET_SIDES } from '../types/activity';
import type {
  ActivityLog,
  StrengthSet,
  MobilitySet,
  CardioSegment,
  Workout,
} from '../types/activity';

// distanceM is a computed virtual — not stored
type StoredActivityLog = Omit<ActivityLog, 'distanceM'>;

// Combined schema covering both StrengthSet and MobilitySet fields.
// TypeScript enforces which fields apply per category; Mongoose stores what's provided.
const setSchema = new Schema<StrengthSet | MobilitySet>(
  {
    reps: { type: Number, default: null },
    weightKg: { type: Number, default: null },
    side: { type: String, enum: SET_SIDES, default: null },
    level: { type: Number, default: null },
    incline: { type: Number, default: null },
    durationSeconds: { type: Number, default: null },
  },
  { _id: false },
);

const cardioSegmentSchema = new Schema<CardioSegment>(
  {
    distanceM: { type: Number, default: null },
    durationSeconds: { type: Number, default: null },
    speedKmh: { type: Number, default: null },
  },
  { _id: false },
);

const activityLogSchema = new Schema<StoredActivityLog>(
  {
    type: { type: String, required: true },
    category: {
      type: String,
      enum: ACTIVITY_CATEGORIES,
      required: true,
    },
    purpose: { type: String, default: undefined },
    durationSeconds: { type: Number, default: null },
    notes: { type: String, default: null },
    sets: { type: [setSchema], default: undefined },
    segments: { type: [cardioSegmentSchema], default: undefined },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

activityLogSchema.virtual('distanceM').get(function () {
  if (!this.segments?.length) return null;
  return this.segments.reduce((sum, s) => sum + (s.distanceM ?? 0), 0);
});

export const ActivityLogModel = model<ActivityLog>(
  'ActivityLog',
  activityLogSchema,
);

const workoutSchema = new Schema<Workout>(
  {
    date: { type: Date, required: true },
    activities: { type: [activityLogSchema], required: true },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

export const WorkoutModel = model<Workout>('Workout', workoutSchema);
