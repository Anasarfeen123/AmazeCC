import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import FreeDayCard from "../components/custom/mobile/FreeDayCard";

afterEach(cleanup);
const card = (over: Partial<Parameters<typeof FreeDayCard>[0]> = {}) => {
  const p = { kind: "free" as const, next: null, onOpenNext: vi.fn(), onExams: vi.fn(), onFreeRooms: vi.fn(), ...over };
  render(<FreeDayCard {...p} />);
  return p;
};

describe("the card for a day without classes", () => {
  it("opens the next day with classes", () => {
    const p = card({ next: { date: new Date(2026, 11, 28), count: 4, tomorrow: false } });
    const row = screen.getByRole("button", { name: /Next classes: Mon,? 28 Dec, 4 classes/ });
    fireEvent.click(row);
    expect(p.onOpenNext).toHaveBeenCalled();
  });

  it("says tomorrow, and has no row when nothing is coming", () => {
    card({ next: { date: new Date(2026, 11, 28), count: 1, tomorrow: true } });
    expect(screen.getByRole("button", { name: /Tomorrow, 1 class$/ })).toBeTruthy();
    cleanup();
    card();
    expect(screen.queryByText(/Next classes/)).toBeNull();
  });

  it("does not call an exam day a free day, and names a holiday", () => {
    card({ kind: "exam", reason: "CAT I" });
    expect(screen.getByText("Exam day, no classes")).toBeTruthy();
    expect(screen.queryByText("Free day")).toBeNull();
    cleanup();
    card({ kind: "holiday", reason: "Christmas" });
    expect(screen.getByText("Christmas")).toBeTruthy();
  });
});
