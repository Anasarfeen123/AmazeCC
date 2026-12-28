import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getModuleRegistry, getRegistryPaletteCommands, quickPinTabs } from "@/lib/navigation/registry";

let flagsLoaded: ((flags: string[]) => void) | undefined;
vi.mock("@/lib/posthog", async (original) => ({
  ...(await original<object>()),
  onFeatureFlags: (cb: (flags: string[]) => void) => void (flagsLoaded = cb),
}));

beforeEach(() => {
  flagsLoaded = undefined;
  vi.resetModules();
});
afterEach(cleanup);

const ctx = { selectTab: () => {} };
const HIDDEN = ["clubs", "tools-cabshare", "cabshare"];

describe("features behind a switch", () => {
  it("leaves hidden features out of the menus and search", () => {
    const ids = getModuleRegistry(ctx).map((e) => e.id);
    for (const id of HIDDEN) expect(ids).not.toContain(id);
    const labels = getRegistryPaletteCommands(ctx).map((c) => c.label);
    for (const label of ["Club Hub", "Cab Share"]) expect(labels).not.toContain(label);
    expect(ids).toEqual(expect.arrayContaining(["tools", "free-class"]));
  });

  it("brings back only the one that is switched on", () => {
    const ids = getModuleRegistry({ ...ctx, shownFeatures: ["clubs"] }).map((e) => e.id);
    expect(ids).toContain("clubs");
    expect(ids).not.toContain("tools-cabshare");
  });

  it("drops pins to hidden features and keeps the rest in order", async () => {
    const { shownPins } = await import("@/lib/featureSwitches");
    expect(shownPins(["cabshare", "academics", "hostel"], [])).toEqual(["academics", "hostel"]);
    expect(shownPins(["cabshare", "academics"], ["cabshare"])).toEqual(["cabshare", "academics"]);
    expect(shownPins(quickPinTabs, []).map((t) => t.id)).not.toContain("cabshare");
  });

  it("follows PostHog in the Tools hub, hidden until it answers", async () => {
    const { default: ToolsHub } = await import("../components/custom/tools/ToolsHub");
    render(<ToolsHub setActiveToolsSubTab={() => {}} />);
    const search = (value: string) =>
      fireEvent.change(screen.getByPlaceholderText("Search tools..."), { target: { value } });
    search("s");
    expect(screen.queryByText("Cab Share")).toBeNull();
    act(() => flagsLoaded!(["show-cab-share", "something-else"]));
    expect(screen.getByText("Cab Share")).toBeTruthy();
    act(() => flagsLoaded!([]));
    expect(screen.queryByText("Cab Share")).toBeNull();
    expect(screen.getByText("Free Classrooms")).toBeTruthy();
  });
});
