import { SCORING_WEIGHTS } from "@/constants";
import type { CategoryScores } from "@/types";

export interface WeightedScoreResult {
  overallScore: number | null;
  weightsUsed: Partial<Record<keyof CategoryScores, number>>;
  availableCategories: (keyof CategoryScores)[];
  unavailableCategories: (keyof CategoryScores)[];
}

/**
 * Deterministic server-side weighted score calculator.
 * Never trusts an AI-generated overall score.
 * Normalizes weights across available (non-null, numeric 0..100) categories.
 */
export function calculateWeightedScore(scores: CategoryScores): WeightedScoreResult {
  const keys = Object.keys(SCORING_WEIGHTS) as (keyof CategoryScores)[];
  const availableCategories: (keyof CategoryScores)[] = [];
  const unavailableCategories: (keyof CategoryScores)[] = [];

  let totalWeight = 0;

  for (const key of keys) {
    const val = scores[key];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0 && val <= 100) {
      availableCategories.push(key);
      totalWeight += SCORING_WEIGHTS[key];
    } else {
      unavailableCategories.push(key);
    }
  }

  if (availableCategories.length === 0 || totalWeight <= 0) {
    return {
      overallScore: null,
      weightsUsed: {},
      availableCategories,
      unavailableCategories,
    };
  }

  const weightsUsed: Partial<Record<keyof CategoryScores, number>> = {};
  let weightedSum = 0;

  for (const key of availableCategories) {
    const normalized = SCORING_WEIGHTS[key] / totalWeight;
    weightsUsed[key] = Math.round(normalized * 1000) / 10; // percentage with 1 decimal
    weightedSum += (scores[key] as number) * normalized;
  }

  const overallScore = Math.max(0, Math.min(100, Math.round(weightedSum)));

  return {
    overallScore,
    weightsUsed,
    availableCategories,
    unavailableCategories,
  };
}

export function clampScore(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function compareCategoryScores(
  previous: CategoryScores,
  current: CategoryScores
): Record<keyof CategoryScores, { before: number | null; after: number | null; delta: number | null }> {
  const keys = Object.keys(SCORING_WEIGHTS) as (keyof CategoryScores)[];
  const out = {} as Record<
    keyof CategoryScores,
    { before: number | null; after: number | null; delta: number | null }
  >;

  for (const k of keys) {
    const before = previous[k];
    const after = current[k];
    out[k] = {
      before,
      after,
      delta:
        typeof before === "number" && typeof after === "number" ? after - before : null,
    };
  }

  return out;
}
