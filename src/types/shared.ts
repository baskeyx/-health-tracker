export const CONFIDENCE_SCORES = ['high', 'medium', 'low'] as const;
export type ConfidenceScore = (typeof CONFIDENCE_SCORES)[number];
