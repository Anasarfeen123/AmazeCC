import { CONFIDENT_CURVE_SAMPLE, isRelativeGrading, type ClassStats } from "./gradeBoundaries";
import type { ComponentStats, CoursePredictionResult } from "./marksPredictor";

export type ConfidenceLevel = "low" | "medium" | "high";
export interface PredictionConfidence {
  level: ConfidenceLevel;
  /** The one thing holding it back, or what it rests on. */
  reason: string;
}

/** Closer than this to a cut-off, one quiz mark can change the letter. */
const NEAR_CUTOFF = 1.5;
const RANK: Record<ConfidenceLevel, number> = { low: 0, medium: 1, high: 2 };

type Prediction = Pick<
  CoursePredictionResult,
  "optimalGrade" | "pacePct" | "boundaries" | "isCurved" | "passIssues" | "theoryStats" | "labStats" | "projectStats"
>;

/** Marks out of 100 that VTOP has published. What-if marks do not count. */
export function publishedMarks(parts: (ComponentStats | null)[]): number {
  let weight = 0;
  let credits = 0;
  for (const part of parts) {
    if (!part || part.assessments.length === 0) continue;
    const share = part.credits > 0 ? part.credits : 1;
    const known = part.assessments
      .filter((a) => a.scoredMark !== null && !a.isSimulated)
      .reduce((sum, a) => sum + a.weightagePercent, 0);
    weight += Math.min(100, known) * share;
    credits += share;
  }
  return credits > 0 ? Math.round(weight / credits) : 0;
}

/**
 * How far to trust the predicted grade, as a level and its reason.
 *
 * Not a percentage: predictions have never been checked against final grades,
 * so a number would claim an accuracy nobody measured. The level is the lowest
 * of three things we do know: how many marks are in, how many classmates the
 * curve rests on, and how close the total is to a cut-off.
 */
export function predictionConfidence(
  prediction: Prediction,
  classStats: ClassStats | null,
  courseType: string,
): PredictionConfidence | null {
  if (!prediction.optimalGrade) return null;
  const decided = prediction.passIssues.some((issue) => issue.certain);
  if (decided) return { level: "high", reason: "A pass rule already decides this." };

  const marks = publishedMarks([prediction.theoryStats, prediction.labStats, prediction.projectStats]);
  const limits: PredictionConfidence[] = [
    {
      level: marks >= 80 ? "high" : marks >= 45 ? "medium" : "low",
      reason: marks > 0 ? `${marks} of 100 marks are in.` : "No marks are in yet.",
    },
  ];

  if (isRelativeGrading(null, courseType)) {
    if (!prediction.isCurved || !classStats) {
      limits.push({ level: "low", reason: "Too few classmates have synced to see the curve." });
    } else if (classStats.manual) {
      limits.push({ level: "medium", reason: "It uses the class average you typed." });
    } else if (classStats.count < CONFIDENT_CURVE_SAMPLE) {
      limits.push({ level: "medium", reason: `Only ${classStats.count} classmates have synced.` });
    }
  }

  const gap = Math.min(
    ...prediction.boundaries.filter((b) => b.limit > 0).map((b) => Math.abs(prediction.pacePct - b.limit)),
  );
  if (gap <= NEAR_CUTOFF) limits.push({ level: "medium", reason: "You are very close to a cut-off." });

  // The first of the lowest: missing marks explain more than the rest.
  return limits.reduce((lowest, next) => (RANK[next.level] < RANK[lowest.level] ? next : lowest));
}
