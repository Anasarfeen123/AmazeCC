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

    // All semesters at once, then just one.
    expect(screen.getByText("Calculus")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Semester" }));
    fireEvent.click(screen.getAllByRole("option")[2]);
    expect(screen.queryByText("Physics")).toBeNull();
    // One semester: its GPA in a bar, not the CGPA cards.
    expect(screen.queryByText("CGPA")).toBeNull();
    fireEvent.click(screen.getByText("Calculus"));
    expect(open).toHaveBeenCalledWith("BMAT101L");

    unmount();
    const back = render(page());
    expect(screen.getByText("Calculus")).toBeTruthy();
    expect(screen.queryByText("Physics")).toBeNull();
    back.unmount();
    render(page());
    expect(screen.getByText("Computer Architecture")).toBeTruthy();
  });

  it("shows everything Grade History did: final grades, totals, GPA and CGPA", () => {
    const grade = (courseCode: string, courseTitle: string, g: string, grandTotal: string) => ({
      courseCode,
      courseTitle,
      courseType: "Theory Only",
      grade: g,
      grandTotal,
    });
    render(
      <SimplifiedAcademicsPage
        startOnPast
        marksData={{ courses: [], cgpa: { cgpa: "8.75", creditsEarned: "43", creditsRequired: "151" } }}
        attendanceData={{ semester: "CH20262701", attendance: [] }}
        pastSemesterData={{ CH20252601: { marks: { courses: [course("BMAT101L", "Calculus", "11")] } } }}
        allGradesData={{
          grades: {
            // Saved marks have no grade, and one course was never saved.
            CH20252601: {
              gpa: "8.50",
              grades: [grade("BMAT101L", "Calculus", "B", "76"), grade("BENG101L", "English", "S", "93")],
            },
            // Results are out but the semester is still the selected one.
            CH20262701: { gpa: "9.10", grades: [grade("BCSE205L", "Computer Architecture", "A", "88")] },
            CH20252605: null,
          },
        }}
      />,
    );
    for (const text of ["8.75", "43/151 cr", "9.10", "GPA 8.50", "GPA 9.10", "76 / 100", "93 / 100", "88 / 100"]) {
      expect(screen.getByText(text), text).toBeTruthy();
    }
  });

  it("syncs what the open tab shows, and searches below the totals", () => {
    const marks = vi.fn();
    const grades = vi.fn();
    render(
      <SimplifiedAcademicsPage
        marksData={{ courses: [course("BCSE205L", "Computer Architecture", "9")] }}
        attendanceData={{ semester: "CH20262705", attendance: [] }}
        allGradesData={{ grades: {} }}
        pastSemesterData={{ CH20252601: { marks: { courses: [course("BMAT101L", "Calculus", "11")] } } }}
        onSyncMarks={marks}
        onSyncGrades={grades}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sync marks" }));
    expect(marks).toHaveBeenCalledOnce();
    expect(grades).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Past semesters" }));
    fireEvent.click(screen.getByRole("button", { name: "Sync grades" }));
    expect(grades).toHaveBeenCalledOnce();
    expect(marks).toHaveBeenCalledOnce();

    const search = screen.getByRole("textbox", { name: "Search your courses" });
    expect(screen.getByText("CGPA").compareDocumentPosition(search)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // The totals stay put while typing, so the box does not jump.
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("CGPA")).toBeTruthy();
  });
  it("loads saved marks for a semester missing from the grades index", () => {
    localStorage.setItem(
      "frozen_marks_CH20252601",
      JSON.stringify({
        courses: [course("BMAT101L", "Calculus", "11")],
      }),
    );
    try {
      const open = vi.fn();
      render(
        <SimplifiedAcademicsPage
          startOnPast
          marksData={{ courses: [] }}
          attendanceData={{ semester: "CH20262705", attendance: [] }}
          allGradesData={{ grades: {} }}
          onSelectCourse={open}
        />,
      );
      expect(screen.getByText("11 / 15")).toBeTruthy();
      expect(screen.getByLabelText("Grade not released").className).toContain("bg-obsidian");
      fireEvent.click(screen.getByText("Calculus"));
      expect(open).toHaveBeenCalledWith("BMAT101L");
    } finally {
      localStorage.removeItem("frozen_marks_CH20252601");
    }
  });
  it("keeps every selected-semester course when only some grades are released", () => {
    render(
      <SimplifiedAcademicsPage
        startOnPast
        marksData={{ courses: [course("BCSE102", "Java", "77"), course("BMAT201", "Mathematics", "65")] }}
        attendanceData={{
          semester: "CH20262701",
          attendance: [{ courseCode: "BPHY201", courseTitle: "Physics", courseType: "Theory Only" }],
        }}
        allGradesData={{
          grades: {
            CH20262701: {
              gpa: "8.00",
              grades: [{ courseCode: "BCSE102", courseTitle: "Java", grade: "B", grandTotal: "77" }],
            },
          },
        }}
      />,
    );
    expect(screen.getByText("Java")).toBeTruthy();
    expect(screen.getByText("Mathematics")).toBeTruthy();
    expect(screen.getByText("Physics")).toBeTruthy();
    expect(screen.getByText("65 / 15")).toBeTruthy();
    expect(screen.getAllByLabelText("Grade not released")).toHaveLength(2);
  });
});
