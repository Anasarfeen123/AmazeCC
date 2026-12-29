import { describe, expect, it } from "vitest";
import { semesterCredits } from "../lib/credits";

const courses = [
  { courseCode: "BCSE101E", courseTitle: "Computer Programming: Python" },
  { courseCode: "BMAT101L", courseTitle: "Calculus" },
];

describe("what a finished semester was worth", () => {
  it("adds every part of a course from the saved classes", () => {
    const rows = [
      { courseCode: "BCSE101E", classId: "1", credits: "1" },
      { courseCode: "BCSE101E", classId: "2", credits: "2" },
      { courseCode: "BMAT101L", classId: "3", credits: "4" },
    ];
    expect(semesterCredits(courses, rows, [])).toBe(7);
  });

  it("falls back to the degree's grade list, by title", () => {
    const list = [
      { basketTitle: "Computer Programming : Python", creditsEarned: "3.0" },
      { basketTitle: "CALCULUS", creditsEarned: "4.0" },
    ];
    expect(semesterCredits(courses, null, list)).toBe(7);
  });

  it("says nothing when one course is unknown", () => {
    expect(semesterCredits(courses, null, [{ basketTitle: "Calculus", creditsEarned: "4.0" }])).toBeNull();
    expect(semesterCredits([], null, [])).toBeNull();
  });
});
