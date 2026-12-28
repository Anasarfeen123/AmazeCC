import { act, cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { getDefaultStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AutoSemesterSwitch from "../components/custom/app/AutoSemesterSwitch";
import { archiveSemester, autoSwitchTarget, markAutoSwitched } from "../lib/semesterRollover";
import { defaultSettings, settingsAtom } from "../store/settingsAtoms";

const KNOWN = ["CH20252605", "CH20252607", "CH20262701", "CH20262705"];
const DEC = new Date(2026, 11, 28);

describe("autoSwitchTarget", () => {
  beforeEach(() => localStorage.clear());

  it("moves forward to the term that has started", () => {
    expect(autoSwitchTarget("CH20262701", KNOWN, DEC)).toBe("CH20262705");
    expect(autoSwitchTarget("CH20252605", KNOWN, new Date(2026, 7, 1))).toBe("CH20262701");
  });

  it("never moves backwards, off a term it does not know, or to summer", () => {
    expect(autoSwitchTarget("CH20262705", KNOWN, new Date(2026, 9, 1))).toBeNull();
    expect(autoSwitchTarget("CH20262705", KNOWN, DEC)).toBeNull();
    expect(autoSwitchTarget("CH19990101", KNOWN, DEC)).toBeNull();
    expect(autoSwitchTarget("", KNOWN, DEC)).toBeNull();
    expect(autoSwitchTarget("CH20252605", KNOWN, new Date(2026, 5, 10))).toBeNull();
  });

  it("happens once per term, so going back to an older one sticks", () => {
    markAutoSwitched("CH20262705");
    expect(autoSwitchTarget("CH20262701", KNOWN, DEC)).toBeNull();
  });
});

describe("AutoSemesterSwitch", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: DEC });
    localStorage.setItem("attendance", JSON.stringify({ attendance: [{ courseCode: "BCSE101E" }] }));
    getDefaultStore().set(settingsAtom, { ...defaultSettings, currSemesterID: "CH20262701" });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("switches by itself, keeps last term's data and says so", () => {
    const onSwitch = vi.fn();
    render(createElement(AutoSemesterSwitch, { enabled: true, onSwitch }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
    expect(onSwitch).toHaveBeenCalledWith("CH20262705");
    expect(localStorage.getItem("frozen_att_CH20262701")).toContain("BCSE101E");
    expect(screen.getByRole("status").textContent).toContain("Winter");
  });

  it("does nothing signed out, and waits for a connection when offline", () => {
    const onSwitch = vi.fn();
    const off = render(createElement(AutoSemesterSwitch, { enabled: false, onSwitch }));
    expect(onSwitch).not.toHaveBeenCalled();
    off.unmount();
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(createElement(AutoSemesterSwitch, { enabled: true, onSwitch }));
    expect(onSwitch).not.toHaveBeenCalled();
    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(onSwitch).toHaveBeenCalledWith("CH20262705");
  });
});

describe("archiveSemester", () => {
  beforeEach(() => localStorage.clear());

  it("copies attendance and marks into the frozen keys", () => {
    localStorage.setItem("attendance", JSON.stringify({ attendance: [{ courseCode: "BCSE101E" }] }));
    localStorage.setItem("marks", JSON.stringify({ courses: [{ courseCode: "BCSE101E" }] }));
    expect(archiveSemester("CH20252607")).toEqual({ attendance: true, marks: true });
    expect(localStorage.getItem("frozen_att_CH20252607")).toContain("BCSE101E");
    expect(localStorage.getItem("frozen_marks_CH20252607")).toContain("BCSE101E");
  });

  it("never overwrites an existing snapshot or saves empty data", () => {
    localStorage.setItem("frozen_att_CH20252607", "KEEP");
    localStorage.setItem("attendance", JSON.stringify({ attendance: [{ courseCode: "X" }] }));
    localStorage.setItem("marks", JSON.stringify({ courses: [] }));
    expect(archiveSemester("CH20252607")).toEqual({ attendance: false, marks: false });
    expect(localStorage.getItem("frozen_att_CH20252607")).toBe("KEEP");
    expect(localStorage.getItem("frozen_marks_CH20252607")).toBeNull();
  });
});
