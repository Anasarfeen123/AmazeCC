import { render, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useAppAppearance } from "../components/custom/app/useAppAppearance";
import { StatTile } from "../components/custom/shared/primitives/Surfaces";
import UniCCStatsStrip from "../components/custom/dashboard/UniCCStatsStrip";
import { privacyCategories } from "../lib/privacyMode";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

describe("privacy mode", () => {
  it("covers CGPA without hiding all other values and respects older hide settings", () => {
    const { rerender } = renderHook(({ settings }) => useAppAppearance(settings, "dark"), {
      initialProps: { settings: { privacyMode: true, CGPAHidden: false, colorPalette: "default" } },
    });
    expect(document.documentElement.classList.contains("privacy-hide-cgpa")).toBe(true);
    expect(document.documentElement.classList.contains("privacy-mode")).toBe(false);
    rerender({ settings: { privacyMode: false, CGPAHidden: true, colorPalette: "default" } });
    expect(document.documentElement.classList.contains("privacy-hide-cgpa")).toBe(true);
    rerender({ settings: { privacyMode: false, CGPAHidden: false, colorPalette: "default" } });
    expect(document.documentElement.classList.contains("privacy-hide-cgpa")).toBe(false);
    expect(privacyCategories({ privacyMode: false, CGPAHidden: true })).toEqual(["cgpa"]);
  });

  it("marks Home and UniCC statistics with the CGPA privacy category", () => {
    const { getByText, container } = render(
      <div data-privacy-zone="home">
        <StatTile label="CGPA" value="8.91" privacyCategory="cgpa" />
        <UniCCStatsStrip cards={[{ id: "cgpa", label: "CGPA", value: "9.12", privacyCategory: "cgpa" }]} />
      </div>,
    );
    expect(getByText("8.91").getAttribute("data-private")).toBe("cgpa");
    expect(getByText("9.12").getAttribute("data-private")).toBe("cgpa");
    expect(container.querySelector('[data-privacy-zone="home"]')).toBeTruthy();
  });

  it("covers a saved privacy choice before the app hydrates", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    const script = layout.match(/id="amaze-privacy-early"[\s\S]*?__html: `([\s\S]*?)`,\s*}}/)?.[1];
    expect(script).toBeTruthy();
    for (const settings of [{ privacyMode: true }, { CGPAHidden: true }, { blurGrades: true }]) {
      const classes = new Set<string>();
      runInNewContext(script!, {
        localStorage: { getItem: () => JSON.stringify(settings) },
        document: { documentElement: { classList: { add: (name: string) => classes.add(name) } } },
      });
      expect(classes.has("privacy-hide-cgpa")).toBe(true);
    }
  });
});
