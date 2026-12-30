import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import UniCCHome from "../components/custom/mobile/UniCCHome";
import { defaultSettings } from "@/store/settingsAtoms";

afterEach(cleanup);
it("moves weekday selection and focus with arrow, Home and End keys", () => {
  render(<UniCCHome attendanceData={{ attendance: [] }} settings={defaultSettings} setActiveTab={vi.fn()} />);
  const selected = screen.getByRole("tab", { selected: true });
  fireEvent.keyDown(selected, { key: "End" });
  const friday = screen.getByRole("tab", { name: "FRI" });
  expect(friday.getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(friday);
  fireEvent.keyDown(friday, { key: "ArrowRight" });
  const monday = screen.getByRole("tab", { name: "MON" });
  expect(document.activeElement).toBe(monday);
  expect(monday.getAttribute("tabindex")).toBe("0");
  expect(friday.getAttribute("tabindex")).toBe("-1");
  fireEvent.keyDown(monday, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(friday);
  fireEvent.keyDown(friday, { key: "Home" });
  expect(document.activeElement).toBe(monday);
});
