export const INTAKE_TYPES = [
  'breakfast',
  'lunch',
  'dinner',
  'snack',
  'drink',
] as const;

export const CONFIDENCE_SCORES = ['high', 'medium', 'low'] as const;

export const INTAKE_CATEGORIES = ['food', 'drink', 'alcohol'] as const;

export const INTAKE_SOURCES = ['label', 'estimated'] as const;

export type IntakeType = (typeof INTAKE_TYPES)[number];
export type IntakeCategory = (typeof INTAKE_CATEGORIES)[number];
export type IntakeSource = (typeof INTAKE_SOURCES)[number];
export type ConfidenceScore = (typeof CONFIDENCE_SCORES)[number];

export type ItemConfidence = {
  score: ConfidenceScore;
  comment?: string;
};

export type ItemEval = {
  name: string;
  evalConfidence: ConfidenceScore;
  evalComment: string;
};

export type Nutrition = {
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  saturatedFatG?: number;
  fibreG?: number;
  sugarG?: number;
  saltG?: number;
  alcoholUnits?: number;
};

export type IntakeItem = {
  name: string;
  brand?: string;
  category: IntakeCategory;
  quantityG?: number;
  quantityMl?: number;
  servingDescription?: string;
  nutrition: Nutrition;
  source?: IntakeSource;
  confidence?: ItemConfidence;
  eval?: ItemEval;
};

export type Intake = {
  date: Date;
  type: IntakeType;
  title?: string;
  items: IntakeItem[];
  totalNutrition: Nutrition; // virtual — computed from items, not stored
  notes?: string;
};
