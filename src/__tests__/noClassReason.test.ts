import { describe, expect, it } from "vitest";
import { buildEnrichedCalendars } from "@/lib/calendarDay";

const teach = { type: "Instructional Day", text: "Instructional Day", category: "General" };
const none = { type: "Instructional Day", text: "No Instructional Day", category: "General" };

describe("no-class reasons", () => {
  // August 2026: 1 Sat, 3 Mon ... 31 Mon.
  const [aug] = buildEnrichedCalendars({
    calendars: [
      {
        month: "August 2026",
        year: 2026,
        days: [
          { date: 1, events: [none] },
          { date: 3, events: [teach] },
          { date: 4, events: [none] },
          { date: 8, events: [none] },
          { date: 10, events: [teach] },
          { date: 12, events: [{ ...none, category: "Riviera" }] },
          { date: 20, events: [teach] },
          { date: 25, events: [none] },
        ],
      },
    ],
  });
  const reason = (d: number) => aug.days.find((x) => x.date === d)?.noClassReason;

  it("explains days before teaching starts", () => {
    expect(reason(1)).toBe("Before classes start");
  });
  it("explains days after the last teaching day", () => {
    expect(reason(25)).toMatch(/after the last teaching day/i);
  });
  it("calls an in-term Saturday a weekend", () => {
    expect(reason(8)).toMatch(/weekend/i);
  });
  it("uses VTOP's own words when it gives them", () => {
    expect(reason(12)).toBe("Riviera");
  });
  it("says so when there is no reason to give", () => {
    expect(reason(4)).toMatch(/without a reason/i);
  });
  it("leaves teaching days alone", () => {
    expect(reason(3)).toBeUndefined();
  });
});
