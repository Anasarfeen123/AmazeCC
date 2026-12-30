import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import UniCCHome, { UniCCAttendanceRing } from "../components/custom/mobile/UniCCHome";
import { defaultSettings } from "@/store/settingsAtoms";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it("does not round attendance below the target into a safe-looking percentage", () => {
  const { container } = render(<UniCCAttendanceRing pct={74.9} target={75} />);
  expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("74.9");
  expect(screen.getByText("74%")).toBeTruthy();
  expect(container.querySelectorAll("circle")[1].getAttribute("stroke")).toBe("#ef4444");
});
it("uses the chosen target and decimal preference", () => {
  const { container, rerender } = render(<UniCCAttendanceRing pct={80.19} target={85} oneDecimal />);
  expect(screen.getByText("80.1%")).toBeTruthy();
  expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toContain("target 85%");
  expect(container.querySelectorAll("circle")[1].getAttribute("stroke")).toBe("#ef4444");
  rerender(<UniCCAttendanceRing pct={85} target={85} />);
  expect(container.querySelectorAll("circle")[1].getAttribute("stroke")).toBe("#eab308");
});
it("keeps a weekday selected when Saturday has no classes", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2027, 0, 2, 10));
  render(<UniCCHome attendanceData={{ attendance: [] }} settings={defaultSettings} setActiveTab={vi.fn()} />);
  expect(screen.getByRole("tab", { selected: true }).textContent).toBe("MON");
  expect(screen.getByText("No classes scheduled for MON.")).toBeTruthy();
});
