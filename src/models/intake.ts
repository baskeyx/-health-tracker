import { Schema, model } from 'mongoose';
import {
  INTAKE_TYPES,
  INTAKE_CATEGORIES,
  INTAKE_SOURCES,
  CONFIDENCE_SCORES,
} from '../types/intake';
import type { Intake, IntakeItem, Nutrition, ItemConfidence, ItemEval } from '../types/intake';

const nutritionSchema = new Schema<Nutrition>(
  {
    caloriesKcal: { type: Number, required: true },
    proteinG: { type: Number, required: true },
    carbsG: { type: Number, required: true },
    fatG: { type: Number, required: true },
    saturatedFatG: { type: Number },
    fibreG: { type: Number },
    sugarG: { type: Number },
    saltG: { type: Number },
    alcoholUnits: { type: Number },
  },
  { _id: false },
);

const itemConfidenceSchema = new Schema<ItemConfidence>(
  {
    score: { type: String, enum: CONFIDENCE_SCORES, required: true },
    comment: { type: String },
  },
  { _id: false },
);

const itemEvalSchema = new Schema<ItemEval>(
  {
    name: { type: String, required: true },
    evalConfidence: { type: String, enum: CONFIDENCE_SCORES, required: true },
    evalComment: { type: String, required: true },
  },
  { _id: false },
);

const intakeItemSchema = new Schema<IntakeItem>(
  {
    name: { type: String, required: true },
    brand: { type: String },
    category: { type: String, enum: INTAKE_CATEGORIES, required: true },
    quantityG: { type: Number },
    quantityMl: { type: Number },
    servingDescription: { type: String },
    nutrition: { type: nutritionSchema, required: true },
    source: { type: String, enum: INTAKE_SOURCES, default: 'estimated' },
    confidence: { type: itemConfidenceSchema },
    eval: { type: itemEvalSchema },
  },
  { _id: false },
);

// totalNutrition is omitted here — provided by the virtual below
const intakeSchema = new Schema<Intake>(
  {
    date: { type: Date, required: true },
    type: { type: String, enum: INTAKE_TYPES, required: true },
    title: { type: String },
    items: { type: [intakeItemSchema], required: true },
    notes: { type: String },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

intakeSchema.virtual('totalNutrition').get(function () {
  const sum = (key: keyof Nutrition) =>
    this.items.reduce((acc, item) => acc + (item.nutrition[key] ?? 0), 0);

  const hasAny = (key: keyof Nutrition) =>
    this.items.some((item) => item.nutrition[key] != null);

  return {
    caloriesKcal: sum('caloriesKcal'),
    proteinG: sum('proteinG'),
    carbsG: sum('carbsG'),
    fatG: sum('fatG'),
    ...(hasAny('saturatedFatG') && { saturatedFatG: sum('saturatedFatG') }),
    ...(hasAny('fibreG') && { fibreG: sum('fibreG') }),
    ...(hasAny('sugarG') && { sugarG: sum('sugarG') }),
    ...(hasAny('saltG') && { saltG: sum('saltG') }),
    ...(hasAny('alcoholUnits') && { alcoholUnits: sum('alcoholUnits') }),
  };
});

intakeSchema.index({ date: -1 });
intakeSchema.index({ type: 1, date: -1 });

export const IntakeModel = model<Intake>('Intake', intakeSchema);
