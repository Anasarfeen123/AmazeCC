import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProfilePage from "../components/custom/header/ProfilePage";

vi.mock("../components/custom/header/PushNotificationManager", () => ({
  default: () => null,
}));

vi.mock("../components/custom/shared/PwaInstallCard", () => ({
  default: () => null,
}));

beforeEach(() => {
  vi.stubGlobal("localStorage", {
    length: 0,
    key: () => null,
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function open(settings: Record<string, unknown> = { pinnedNavTabs: [] }) {
  const setSettings = vi.fn();
  render(
    <ProfilePage
      currSemesterID=""
      username=""
      password=""
      settings={settings}
      setSettings={setSettings}
      setResidentialStatus={vi.fn()}
      setIsDayscholarWithBus={vi.fn()}
      isLoggedIn={false}
      handleLogOutRequest={vi.fn()}
    />,
  );
  /** What the last change does to these settings. */
  const saved = () => setSettings.mock.calls.at(-1)![0](settings);
  return { setSettings, saved };
}

describe("Settings", () => {
  it("hides the CGPA from the quick settings", () => {
    const { saved } = open();
    fireEvent.click(screen.getByRole("switch", { name: /Hide my CGPA/ }));
    expect(saved()).toMatchObject({ privacyMode: true, privacyCategories: ["cgpa"] });
  });

  it("opens Home & bottom bar and hides a Home card", () => {
    const { saved } = open();
    fireEvent.click(screen.getByRole("button", { name: /Home & bottom bar/ }));
    const card = screen.getByRole("switch", { name: /Exam countdown/ });
    expect(card.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(card);
    expect(saved().homeHidden).toEqual(["exams"]);
  });

  it("stops at four bottom bar pages and says so", () => {
    const { setSettings } = open({ pinnedNavTabs: ["attendance", "academics", "hostel", "tools"] });
    fireEvent.click(screen.getByRole("button", { name: /Home & bottom bar/ }));
    fireEvent.click(screen.getByRole("button", { name: "Libraries" }));
    expect(setSettings).not.toHaveBeenCalled();
    expect(screen.getByText(/You already have 4/)).toBeTruthy();
  });

  it("finds a single setting by another word for it and opens its page", () => {
    open();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search settings" }), { target: { value: "bunk" } });
    fireEvent.click(screen.getByRole("button", { name: /Attendance goal/ }));
    expect(screen.getByRole("slider", { name: /Keep every course above/ })).toBeTruthy();
  });

  it("warns about a goal under VIT's 75%", () => {
    open({ targetAttendance: 70 });
    fireEvent.click(screen.getByRole("button", { name: /Semester & campus/ }));
    expect(screen.getByText(/under VIT's 75% rule/)).toBeTruthy();
  });

  it("asks before resetting settings, and keeps who the student is", () => {
    const { setSettings, saved } = open({
      pinnedNavTabs: [],
      uiSize: "large",
      currSemesterID: "CH20262701",
      residentialStatus: "dayscholar",
    });
    fireEvent.click(screen.getByRole("button", { name: /^Advanced/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Reset settings/ }));
    expect(setSettings).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Reset settings" }).at(-1)!);
    expect(saved()).toMatchObject({ currSemesterID: "CH20262701", residentialStatus: "dayscholar" });
    expect(saved().uiSize).toBeUndefined();
  });

  it("goes back from Servers to Advanced", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: /^Advanced/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Servers/ }));
    expect(screen.getByText("Server order")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByRole("button", { name: /^Servers/ })).toBeTruthy();
  });
});
