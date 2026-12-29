import { describe, expect, it } from "vitest";
import { skipAllowance } from "../lib/attendancePredictor";

describe("skipAllowance", () => {
  // The answer must match trying every number of skips one by one.
  it("never offers a skip that ends below target, nor holds one back", () => {
    for (const isLab of [false, true]) {
      const w = isLab ? 2 : 1;
      for (const target of [75, 80, 85]) {
        for (let total = 0; total <= 30; total += w) {
          for (let attended = 0; attended <= total; attended += w) {
            for (const left of [0, 1, 5, 14]) {
              const ends = (skip: number) => 100 * (attended + (left - skip) * w) >= target * (total + left * w);
              let best = 0;
              while (best < left && ends(best + 1)) best++;
              const { canSkip } = skipAllowance({ attended, total, left, isLab, target });
              expect(canSkip).toBe(best);
            }
          }
        }
      }
    }
  });

  it("5 of 7 with 14 left allows 3, not 4", () => {
    const base = { attended: 5, total: 7, left: 14, isLab: false, target: 75 };
    expect(skipAllowance(base).canSkip).toBe(3);
    expect(skipAllowance({ ...base, skipping: 3 })).toEqual({ canSkip: 0, finalPct: (16 / 21) * 100 });
    expect(skipAllowance({ ...base, skipping: 4 }).finalPct).toBeLessThan(75);
  });
});
