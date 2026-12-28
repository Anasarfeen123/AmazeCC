import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import SimplifiedMobileHome from "../components/custom/mobile/SimplifiedMobileHome";

afterEach(cleanup);

describe("Home attendance cards", () => {
  it("shows attendance with the goal marker and how many courses are below it", () => {
    render(
      <SimplifiedMobileHome
        {...({
          attendanceData: {
            attendance: [
              {
                courseCode: "CSE1001",
                courseTitle: "Fundamentals of Artificial Intelligence and Machine Learning",
                slotName: "A1",
                attendancePercentage: "41.86",
                attendedClasses: "18",
                totalClasses: "43",
              },
            ],
          },
          marksData: {},
          hostelData: {},
          moodleData: [],
          calendarData: { calendars: [] },
          ScheduleData: { Schedule: {} },
          settings: {},
          setSettings: vi.fn(),
          IDs: {},
          setActiveTab: vi.fn(),
          setActiveSubTab: vi.fn(),
          setActiveAttendanceSubTab: vi.fn(),
          handleReloadRequest: vi.fn(),
          onOpenCommandPalette: vi.fn(),
        } as any)}
      />,
    );
    const meter = screen.getByRole("meter", { name: "42% of classes attended; the mark shows 75%" });
    const attendanceCard = meter.parentElement!.parentElement!;
    expect(within(attendanceCard).getByText("18/43")).toBeTruthy();
    expect(within(attendanceCard).getByText("1 course below 75%")).toBeTruthy();
    expect(meter.querySelector('[data-target-tick="75"]')).toBeTruthy();
    // No rotating cards, shortcuts or install offer (Home is for today).
    expect(screen.queryByRole("region", { name: "Rotating insights" })).toBeNull();
    expect(screen.queryByText("Credits")).toBeNull();
    expect(screen.queryByText("Skip plan")).toBeNull();
  });
});
