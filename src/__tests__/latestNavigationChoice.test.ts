import { describe, expect, it } from "vitest";
import { defaultEngineConfig } from "@/lib/ui-engine/core/config";
import { shouldUseOriginalRedesignNavigation } from "@/lib/ui-engine/core/latestNavigation";

describe("redesign navigation integration", () => {
  it("uses the original navigation by default only for the new look", () => {
    const config = defaultEngineConfig();
    expect(shouldUseOriginalRedesignNavigation("anas", config, {}, "home")).toBe(true);
    expect(shouldUseOriginalRedesignNavigation("classic", config, {}, "home")).toBe(false);
  });
  it("honors explicit feature and per-screen navigation choices", () => {
    const config = defaultEngineConfig();
    expect(
      shouldUseOriginalRedesignNavigation(
        "anas",
        config,
        { "sidebar-style": { enabled: true, variant: "rounded" } },
        "home",
      ),
    ).toBe(false);
    config.screens = { home: { ux: { "mobile-nav": "mobile-nav.rounded" } } } as typeof config.screens;
    expect(shouldUseOriginalRedesignNavigation("anas", config, {}, "home")).toBe(false);
    expect(shouldUseOriginalRedesignNavigation("anas", config, {}, "settings")).toBe(true);
  });
});
