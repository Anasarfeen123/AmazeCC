import { describe, expect, it } from "vitest";
import { activateEntry, getMenu, getModuleRegistry, getRegistryPaletteCommands } from "@/lib/navigation/registry";

const base = { selectTab: () => {} };
const ids = (ctx: Partial<Parameters<typeof getMenu>[0]> = {}) =>
  Object.fromEntries(getMenu({ ...base, ...ctx }).map((g) => [g.id, g.items.map((e) => e.id)]));

describe("the menu", () => {
  it("is short: three groups and Settings", () => {
    expect(ids({ isHosteller: true })).toEqual({
      attendance: ["calendar", "tools-attendance-predictor", "tool-od-hours"],
      academics: ["academics-courses", "academics-schedule", "academics-grades", "tools-marks-predictor"],
      campus: ["hostel", "free-class", "faculty-schedule", "friend-finder"],
      account: ["profile"],
    });
  });

  it("shows Transport to day scholars and Hostel to hostellers, never both", () => {
    expect(ids({ residentialStatus: "dayscholar" }).campus).toContain("transport");
    expect(ids({ residentialStatus: "dayscholar" }).campus).not.toContain("hostel");
    expect(ids({ residentialStatus: "hosteller" }).campus).not.toContain("transport");
  });

  it("shows the FFCS planner only while it is switched on", () => {
    expect(ids().campus).not.toContain("ffcs");
    expect(ids({ shownFeatures: ["ffcsMenu"] }).campus).toContain("ffcs");
  });

  it("keeps every page it leaves out in search", () => {
    const sheet = getModuleRegistry(base)
      .filter((e) => e.surfaces.appLibrarySearch)
      .map((e) => e.id);
    const palette = getRegistryPaletteCommands(base).map((c) => c.id.replace("registry-", ""));
    for (const id of [
      "events",
      "libraries",
      "payments",
      "paper-scanner",
      "student-report",
      "tools-tasks",
      "tools-qbank",
      "tools",
      "ffcs",
      "academics-curriculum",
    ]) {
      expect(sheet).toContain(id);
      expect(palette).toContain(id);
    }
  });

  it("opens the grade predictor inside Academics", () => {
    const opened: string[] = [];
    const ctx = { selectTab: (t: string) => opened.push(t), setActiveSubTab: (t: string) => opened.push(t) };
    activateEntry(getMenu(ctx)[1].items[3], ctx);
    expect(opened).toEqual(["academics", "marks-predictor"]);
  });
});
