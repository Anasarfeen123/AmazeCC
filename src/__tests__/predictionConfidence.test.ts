import { describe, expect, it } from "vitest";
import { ABSOLUTE_GRADE_BOUNDARIES } from "../lib/gradeBoundaries";
import type { ComponentStats } from "../lib/marksPredictor";
import { predictionConfidence, publishedMarks } from "../lib/predictionConfidence";

const part = (credits: number, ...rows: [weight: number, mark: number | null, whatIf?: boolean][]) =>
  ({
    credits,
    assessments: rows.map(([weightagePercent, scoredMark, isSimulated = false]) => ({
      weightagePercent,
      scoredMark,
      isSimulated,
    })),
  }) as unknown as ComponentStats;

const predict = (theoryStats: ComponentStats, more: Record<string, unknown> = {}) => ({
  optimalGrade: { letter: "A", tone: "", description: "" },
  pacePct: 85,
  boundaries: ABSOLUTE_GRADE_BOUNDARIES,
  isCurved: true,
  passIssues: [],
  theoryStats,
  labStats: null,
  projectStats: null,
  ...more,
});
const cls = (count: number) => ({ count, mean: 70, sd: 10 });
const FULL = part(3, [60, 50], [40, 80]);
const HALF = part(3, [30, 25], [20, 15], [50, null]);

describe("how far to trust a predicted grade", () => {
  it("rises as real marks come in", () => {
    const level = (p: ComponentStats) => predictionConfidence(predict(p), cls(40), "Theory Only");
    expect(level(part(3, [15, 40], [85, null]))).toEqual({ level: "low", reason: "15 of 100 marks are in." });
    expect(level(HALF)).toEqual({ level: "medium", reason: "50 of 100 marks are in." });
    expect(level(FULL)?.level).toBe("high");
  });

  it("does not count marks the student made up", () => {
    expect(publishedMarks([part(3, [15, 40], [85, 90, true])])).toBe(15);
  });

  it("weighs theory and lab by their credits", () => {
    expect(publishedMarks([part(3, [100, 80]), part(1, [100, null])])).toBe(75);
  });

  it("falls when the class behind the curve is small or missing", () => {
    expect(predictionConfidence(predict(FULL), cls(6), "Theory Only")).toEqual({
      level: "medium",
      reason: "Only 6 classmates have synced.",
    });
    expect(predictionConfidence(predict(FULL, { isCurved: false }), null, "Theory Only")?.level).toBe("low");
  });

  it("needs no classmates for a lab, which has fixed cut-offs", () => {
    expect(predictionConfidence(predict(FULL, { isCurved: false }), null, "Lab Only")?.level).toBe("high");
  });

  it("falls beside a cut-off, and says nothing without a grade", () => {
    expect(predictionConfidence(predict(FULL, { pacePct: 80.5 }), cls(40), "Theory Only")?.reason).toContain("cut-off");
    expect(predictionConfidence(predict(FULL, { optimalGrade: null }), cls(40), "Theory Only")).toBeNull();
  });
});
