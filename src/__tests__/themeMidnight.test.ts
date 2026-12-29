import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { APP_THEMES, isDarkTheme, themeDisplayLabel } from "@/lib/theme";

const layout = fs.readFileSync(path.resolve(process.cwd(), "src/app/layout.tsx"), "utf8");
const script = layout.match(/id="amaze-theme-midnight-early"[\s\S]*?__html: `([\s\S]*?)`,\s*}}/)?.[1];

function earlyTheme(saved: string | null) {
  if (!script) throw new Error("Early theme script not found");
  let value = saved;
  const classes = new Set<string>();
  runInNewContext(script, {
    localStorage: { getItem: () => value, setItem: (_key: string, next: string) => (value = next) },
    document: {
      documentElement: { classList: { add: (v: string) => classes.add(v), remove: (v: string) => classes.delete(v) } },
    },
  });
  return { value, night: classes.has("night") };
}

describe("two-theme appearance", () => {
  it("offers Light and Dark and recognizes older dark preferences", () => {
    expect(APP_THEMES).toEqual(["light", "dark"]);
    expect(isDarkTheme("dark")).toBe(true);
    expect(isDarkTheme("midnight")).toBe(true);
    expect(themeDisplayLabel("midnight")).toBe("Dark");
    expect(layout).toContain('themes={["light", "dark"]}');
  });

  it("applies black Dark early and migrates legacy Night and Midnight choices", () => {
    expect(earlyTheme("light")).toEqual({ value: "light", night: false });
    expect(earlyTheme("dark")).toEqual({ value: "dark", night: true });
    expect(earlyTheme(null)).toEqual({ value: null, night: true });
    expect(earlyTheme("midnight")).toEqual({ value: "dark", night: true });
    expect(earlyTheme("night")).toEqual({ value: "dark", night: true });
  });
});
