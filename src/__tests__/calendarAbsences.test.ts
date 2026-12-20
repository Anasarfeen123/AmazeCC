import { describe, expect, it } from "vitest";
import { buildAttendanceByDate } from "../lib/calendarDay";

describe("calendar absences", () => {
  it("reads raw VTOP rows, trimming the status", () => {
    const byDate = buildAttendanceByDate([
      { courseCode: "BCSE302L", courseTitle: "DBMS", viewLink: [{ date: "04-Dec-2026", status: " Absent " }] },
    ]);
    expect(byDate.get("2026-12-04")?.absent).toBe(1);
  });

  it("reads normalised courses too (their records sit in attendance.history)", () => {
    const byDate = buildAttendanceByDate([
      {
        code: "BCSE302L",
        title: "DBMS",
        attendance: {
          history: [
            { date: "07-Dec-2026", status: "Absent" },
            { date: "08-Dec-2026", status: "Present" },
          ],
        },
      },
    ]);
    expect(byDate.get("2026-12-07")?.absent).toBe(1);
    expect(byDate.get("2026-12-07")?.courses[0].courseCode).toBe("BCSE302L");
    expect(byDate.get("2026-12-08")?.present).toBe(1);
  });
});
