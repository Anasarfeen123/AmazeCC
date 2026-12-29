import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AttendanceCalendarView from "@/components/custom/attendance/AttendanceCalendarView";

const month = (name: string, year: number, days: number) => ({
  month: name,
  year,
  days: Array.from({ length: days }, (_, i) => ({ date: i + 1 })),
});
const calendars = [month("NOVEMBER", 2026, 30), month("DECEMBER", 2026, 31), month("JANUARY", 2027, 31)];
const show = (historyList: any[], analyzeCalendars: any[] = calendars) =>
  render(<AttendanceCalendarView compact analyzeCalendars={analyzeCalendars} historyList={historyList} />);

describe("subject calendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 2));
  });
  afterEach(() => void vi.useRealTimers());

  it("reads VTOP's dates day first: 07/12/2026 is 7 December", () => {
    show([
      { date: "07/12/2026", status: "Absent" },
      { date: "21/12/2026", status: "Present" },
    ]);
    // January has nothing marked, so it opens on December.
    expect(screen.getByTitle("7: absent")).toBeTruthy();
    expect(screen.getByTitle("21: present")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /JULY/ })).toBeNull();
  });

  it("shows marked months the published calendar leaves out", () => {
    show([
      { date: "12-Aug-2026", status: "Absent" },
      { date: "14-Dec-2026", status: "Present" },
    ]);
    expect(screen.getByTitle("14: present")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "AUGUST 2026" }));
    expect(screen.getByRole("button", { name: "AUGUST 2026" }).className).toContain("bg-indigo-600");
  });

  it("still shows classes when there is no published calendar", () => {
    show([{ date: "12-Aug-2026", status: "Absent" }], []);
    expect(screen.getByTitle("12: absent")).toBeTruthy();
  });
});
