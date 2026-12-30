import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SimplifiedAcademicsPage from "@/components/custom/exams/LatestAcademicsPage";
import { publishedBoundaries } from "@/lib/latestGradeHistory";

const range = {
  S: ">=87",
  A: ">=73 and <87",
  B: ">=63 and < 73",
  C: ">=58 and <63",
  D: ">=53 and <58",
  E: ">=48 and <53",
  F: "<48",
};

describe("VTOP's published cut-offs", () => {
  it("reads them as the meter's ladder", () => {
    expect(publishedBoundaries(range)?.map((b) => `${b.grade}${b.limit}`)).toEqual([
      "S87",
      "A73",
      "B63",
      "C58",
      "D53",
      "E48",
      "F0",
    ]);
  });
  it("draws no meter from missing or jumbled ones", () => {
    expect(publishedBoundaries(null)).toBeNull();
    expect(publishedBoundaries({ ...range, B: "" })).toBeNull();
    expect(publishedBoundaries({ ...range, A: ">=90 and <95" })).toBeNull();
  });
});

describe("a finished subject on a phone", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("opens the predictor's meter on the official grade, then the full page", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }));
    const open = vi.fn();
    const item = { courseCode: "BEEE102L", courseTitle: "Electrical", courseType: "Theory Only", range };
    render(
      <SimplifiedAcademicsPage
        startOnPast
        marksData={{ courses: [] }}
        attendanceData={{ semester: "CH20262705", attendance: [] }}
        pastSemesterData={{}}
        // 72.6 rounds up to an A on the ladder; VTOP said B, and VTOP wins.
        allGradesData={{ grades: { CH20242501: { gpa: "8", grades: [{ ...item, grade: "B", grandTotal: "72.6" }] } } }}
        onSelectCourse={open}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Electrical/ }));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole("img", { name: "Grade meter: 72.6 percent, grade B" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open full details" }));
    expect(open).toHaveBeenCalledWith("BEEE102L");
  });
});
