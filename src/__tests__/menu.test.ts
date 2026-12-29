import { describe, expect, it } from "vitest";
import {
  activateEntry,
  getMenu,
  getModuleRegistry,
  getRegistryPaletteCommands,
  quickPinTabs,
} from "@/lib/navigation/registry";
import { ALL_FEATURES } from "@/lib/featureSwitches";
import { isRemovedHostelPage, isRemovedTab, isRemovedTool } from "@/lib/navigation/removedPages";
import { NAV_SHORTCUTS } from "@/lib/shortcuts";
import { listModes, resolveMode, type SyncMode } from "@/lib/sync-engine/sync-modes";

const base = { selectTab: () => {} };
const ids = (ctx: Partial<Parameters<typeof getMenu>[0]> = {}) =>
  Object.fromEntries(getMenu({ ...base, ...ctx }).map((g) => [g.id, g.items.map((e) => e.id)]));

describe("the menu", () => {
  it("is short: three groups, Settings and About us", () => {
    expect(ids({ isHosteller: true })).toEqual({
      attendance: ["calendar", "tools-attendance-predictor", "tool-od-hours"],
      academics: ["academics-courses", "academics-schedule", "academics-grades", "tools-marks-predictor"],
      campus: ["hostel-mess", "hostel-laundry", "free-class", "faculty-schedule"],
      account: ["profile", "about"],
    });
  });

  it("shows Transport to day scholars and Hostel to hostellers, never both", () => {
    expect(ids({ residentialStatus: "dayscholar" }).campus).toContain("transport");
    expect(ids({ residentialStatus: "dayscholar" }).campus).not.toContain("hostel-mess");
    expect(ids({ residentialStatus: "hosteller" }).campus).not.toContain("transport");
  });

  it("shows the FFCS planner only while it is switched on", () => {
    expect(ids().campus).not.toContain("ffcs");
    expect(ids({ shownFeatures: ["ffcsMenu"] }).campus).toContain("ffcs");
  });

  it("keeps curriculum, the planner and Tools in search", () => {
    const palette = getRegistryPaletteCommands(base).map((c) => c.id.replace("registry-", ""));
    expect(palette).toEqual(expect.arrayContaining(["academics-curriculum", "ffcs", "tools"]));
  });

  it("has no way into the pages that were removed", () => {
    const everything = getModuleRegistry({ ...base, isHosteller: true, shownFeatures: ALL_FEATURES });
    const removed = everything.filter((e) => {
      const t = e.target;
      if (t.kind === "tab") return isRemovedTab(t.tab);
      if (t.kind !== "tabSub") return false;
      return (
        isRemovedTab(t.tab) ||
        (t.tab === "tools" && isRemovedTool(t.subtab)) ||
        (t.tab === "hostel" && isRemovedHostelPage(t.subtab))
      );
    });
    expect(removed.map((e) => e.id)).toEqual([]);
    for (const s of NAV_SHORTCUTS) expect(isRemovedTab(s.target.tab)).toBe(false);
    for (const p of quickPinTabs) expect(isRemovedTab(p.id)).toBe(false);
  });

  it("no longer runs the Social upload, even from a sync saved earlier", () => {
    const saved = { id: "mine", label: "Mine", steps: [{ op: "hostel" }, { op: "social" }] } as unknown as SyncMode;
    expect(resolveMode("mine", [saved])!.steps.map((s) => s.op)).toEqual(["hostel"]);
    for (const m of listModes()) expect(m.steps.map((s) => s.op)).not.toContain("social");
  });

  it("opens the grade predictor inside Academics", () => {
    const opened: string[] = [];
    const ctx = { selectTab: (t: string) => opened.push(t), setActiveSubTab: (t: string) => opened.push(t) };
    activateEntry(getMenu(ctx)[1].items[3], ctx);
    expect(opened).toEqual(["academics", "marks-predictor"]);
  });
});
