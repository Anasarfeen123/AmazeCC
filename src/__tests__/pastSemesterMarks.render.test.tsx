import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SimplifiedAcademicsPage from "../components/custom/exams/SimplifiedAcademicsPage";

const course = (courseCode: string, courseTitle: string, weightageMark: string, grade?: string) => ({
  courseCode,
  courseTitle,
  courseType: "Theory Only",
  slot: "A1",
  grade,
  assessments: [{ title: "CAT", maxMark: "50", weightagePercent: "15", scoredMark: "40", weightageMark }],
});
const page = (onSelectCourse = vi.fn()) => (
  <SimplifiedAcademicsPage
    marksData={{ courses: [course("BCSE205L", "Computer Architecture", "9")] }}
    attendanceData={{ semester: "CH20262705", attendance: [] }}
    allGradesData={{ grades: {} }}
    pastSemesterData={{
      CH20252601: { marks: { courses: [course("BMAT101L", "Calculus", "11")] } },
      CH20252605: { marks: { courses: [course("BPHY101L", "Physics", "12", "A")] } },
    }}
    onSelectCourse={onSelectCourse}
  />
);

describe("past semester marks", () => {
  it("shows them without switching semester, and comes back to the same one", () => {
    const open = vi.fn();
    const { unmount } = render(page(open));
    expect(screen.getByText("Computer Architecture")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Past semesters" }));
    // Latest finished semester first, with the marks next to the grade.
    expect(screen.getByText("Physics")).toBeTruthy();
    expect(screen.getByText("12 / 15")).toBeTruthy();
    expect(screen.queryByText("Computer Architecture")).toBeNull();

    fireEvent.click(screen.getAllByRole("tab")[1]);
    fireEvent.click(screen.getByText("Calculus"));
    expect(open).toHaveBeenCalledWith("BMAT101L");

    unmount();
    const back = render(page());
    expect(screen.getByText("Calculus")).toBeTruthy();
    back.unmount();
    render(page());
    expect(screen.getByText("Computer Architecture")).toBeTruthy();
  });
});
