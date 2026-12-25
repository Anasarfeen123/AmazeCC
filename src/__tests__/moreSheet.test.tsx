import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import AppLibraryPortal from "../components/custom/header/AppLibraryPortal";
import { currentRow } from "../lib/navigation/currentRow";
import { installLocalStorage } from "./helpers/localStorage";

const props = (over: Record<string, unknown> = {}) => ({
  open: true,
  onClose: vi.fn(),
  settings: { currSemesterID: "CH20252601", pinnedNavTabs: ["academics", "attendance"] },
  selectTab: vi.fn(),
  setActiveSubTab: vi.fn(),
  setActiveToolsSubTab: vi.fn(),
  setHostelActiveSubTab: vi.fn(),
  handleLogOutRequest: vi.fn(),
  handleReloadRequest: vi.fn(),
  handleThemeChange: vi.fn(),
  togglePin: vi.fn(),
  isHosteller: true,
  theme: "light",
  here: currentRow({ tab: "home" }),
  ...over,
});
const show = (over = {}) => {
  const p = props(over);
  render(<AppLibraryPortal {...p} />);
  return p;
};
const tiles = (group: string) =>
  within(screen.getByRole("region", { name: group }))
    .getAllByRole("button")
    .map((b) => b.textContent?.replace("\u00AD", ""));
const search = (value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name: "Search pages" }), { target: { value } });

beforeEach(() => void installLocalStorage().clear());
afterEach(cleanup);

describe("the phone's More sheet", () => {
  it("lists every page in its category, before the quick settings", () => {
    show();
    expect(screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual([
      "Study",
      "Campus",
      "Hostel",
      "Tools",
      "Others",
      "Account",
      "Quick settings",
    ]);
    expect(tiles("Study")).toEqual([
      "Calendar",
      "Skip plan",
      "My Courses & Marks",
      "Exam Schedule",
      "Grade History",
      "Curriculum",
    ]);
    expect(tiles("Hostel")).toEqual(["Hostel Hub", "Mess Menu", "Laundry", "Leave / Gatepass", "Room Counselling"]);
  });

  it("shows buses instead of hostel pages to day scholars", () => {
    show({ isHosteller: false });
    expect(tiles("Others")).toEqual(["Announcements", "Libraries", "Student Report", "Payments", "Transport"]);
    expect(screen.queryByRole("region", { name: "Hostel" })).toBeNull();
  });

  it.each([
    [{ tab: "academics", academicsSub: "grades" }, "Grade History"],
    [{ tab: "od" }, "Calendar"],
    [{ tab: "hostel", hostelSub: "mess" }, "Mess Menu"],
    [{ tab: "tools", toolsSub: "marks-predictor" }, "Tools"],
    [{ tab: "home" }, null],
  ])("marks the page you are on: %o", (where, name) => {
    show({ here: currentRow(where) });
    const marked = screen.getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "page");
    expect(marked.map((b) => b.textContent)).toEqual(name ? [name] : []);
  });

  it("opens a page and closes", () => {
    const p = show();
    fireEvent.click(screen.getByRole("button", { name: "Grade History" }));
    expect(p.selectTab).toHaveBeenCalledWith("academics");
    expect(p.setActiveSubTab).toHaveBeenCalledWith("grades");
    expect(p.onClose).toHaveBeenCalled();
  });

  it("searches pages, including ones without a tile, and hides the rest", () => {
    show();
    search(" od hours ");
    expect(screen.getByRole("button", { name: "OD Hours" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 page found");
    expect(screen.queryByText("Quick settings")).toBeNull();
    search("zzz");
    expect(screen.getByRole("status").textContent).toContain("No page called “zzz”");
    fireEvent.click(screen.getByRole("button", { name: "Show all pages" }));
    expect(screen.getByText("Quick settings")).toBeTruthy();
  });

  it("keeps theme, bottom bar shortcuts and the problem report", () => {
    const p = show();
    fireEvent.click(screen.getByRole("button", { name: "Night theme" }));
    expect(p.handleThemeChange.mock.calls[0][0]).toBe("night");
    expect(screen.getByRole("button", { name: "Light theme" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("2 of 4")).toBeTruthy();
    fireEvent.click(screen.getByText(/Libraries/, { selector: "details button" }));
    expect(p.togglePin).toHaveBeenCalledWith("libraries");
    fireEvent.click(screen.getByRole("button", { name: "Report a problem" }));
    expect(p.onClose).toHaveBeenCalled();
  });
});
