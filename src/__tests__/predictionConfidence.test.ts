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

  it("rises as more of the class joins", () => {
    const of = (count: number) => predictionConfidence(predict(FULL), cls(count), "Theory Only");
    expect(of(6)).toEqual({ level: "low", reason: "6 of about 65 classmates have joined." });
    expect(of(16)?.level).toBe("low");
    expect(of(17)?.level).toBe("medium");
    expect(of(32)?.level).toBe("medium");
    expect(of(33)).toEqual({ level: "high", reason: "33 of about 65 classmates have joined." });
    expect(of(70)?.reason).toBe("70 classmates have joined.");
    expect(predictionConfidence(predict(FULL, { isCurved: false }), null, "Theory Only")?.level).toBe("low");
  });

  it("needs no classmates for a lab, which has fixed cut-offs", () => {
    expect(predictionConfidence(predict(FULL, { isCurved: false }), null, "Lab Only")?.level).toBe("high");
  });

  it("rises as the score moves away from the nearest cut-off", () => {
    const at = (pacePct: number) => predictionConfidence(predict(FULL, { pacePct }), cls(60), "Theory Only");
    expect(at(80)).toEqual({ level: "low", reason: "Your score is right on the A cut-off." });
    expect(at(80.5)).toEqual({ level: "low", reason: "Your score is 0.5 above the A cut-off." });
    expect(at(88)).toEqual({ level: "medium", reason: "Your score is 2 below the S cut-off." });
    expect(at(83)?.level).toBe("high");
    expect(at(97)?.level).toBe("high");
  });

  it("ignores the distance once fixed cut-offs and every mark are known", () => {
    const lab = predictionConfidence(predict(FULL, { pacePct: 80.2, isCurved: false }), null, "Lab Only");
    expect(lab?.level).toBe("high");
  });

  it("says nothing without a grade", () => {
    expect(predictionConfidence(predict(FULL, { optimalGrade: null }), cls(40), "Theory Only")).toBeNull();
  });
});
