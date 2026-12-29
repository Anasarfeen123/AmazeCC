import { describe, expect, it } from "vitest";
import { courseCredits } from "../lib/credits";

describe("courseCredits", () => {
  it("adds the lab half to the theory half", () => {
    expect(courseCredits({ theory: { credits: "2.0" }, lab: { credits: "2.0" }, credits: 2 })).toBe(4);
    expect(courseCredits({ theory: { credits: 3 }, lab: { credits: 1 }, credits: 1 })).toBe(4);
  });

  it("keeps a theory-only or lab-only course as it is", () => {
    expect(courseCredits({ theory: { credits: "3.0" }, lab: null })).toBe(3);
    expect(courseCredits({ theory: null, lab: { credits: "1.0" } })).toBe(1);
  });

  it("uses the course's own credits when no half has any, and 0 when nothing is known", () => {
    expect(courseCredits({ theory: { credits: "" }, lab: null, credits: 4 })).toBe(4);
    expect(courseCredits({ theory: {}, lab: {} })).toBe(0);
    expect(courseCredits(null)).toBe(0);
  });

  // A row's credits are the C of "L T P J C"; a project part is a third row.
  it("adds every part VTOP lists, project included", () => {
    const rows = [
      { courseCode: "BCSE999E(T)", classId: "CH1", credits: "2.0" },
      { courseCode: "BCSE999E(L)", classId: "CH2", credits: "1.0" },
      { courseCode: "BCSE999E(T)", classId: "CH3", credits: "1.0" },
      { courseCode: "BCSE111L(T)", classId: "CH4", credits: "3.0" },
    ];
    // Grouped, the project row has replaced the theory one.
    const grouped = { courseCode: "BCSE999E", theory: { credits: "1.0" }, lab: { credits: "1.0" } };
    expect(courseCredits(grouped, rows)).toBe(4);
    expect(courseCredits(grouped, [...rows, rows[0]])).toBe(4);
    expect(courseCredits({ courseCode: "BCSE111L", theory: { credits: "3.0" }, lab: null }, rows)).toBe(3);
  });

  it("falls back to the halves when no row is known", () => {
    const course = { courseCode: "BCSE999E", theory: { credits: 3 }, lab: { credits: 1 } };
    expect(courseCredits(course, [])).toBe(4);
    expect(courseCredits(course, [{ courseCode: "BCSE999E(T)", classId: "CH1", credits: null }])).toBe(4);
  });
});
