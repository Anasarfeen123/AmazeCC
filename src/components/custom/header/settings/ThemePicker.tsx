"use client";

import { useTheme } from "next-themes";
import { SegmentedControl } from "../../shared/primitives";

/** Light, Dark or Night. In Appearance and at the top of Settings. */
export default function ThemePicker({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const { theme, setTheme } = useTheme();
  const pick = (next: string) => {
    if (theme === next) return;
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(() => setTheme(next));
    else setTheme(next);
  };
  return (
    <SegmentedControl
      grow
      value={theme === "night" || theme === "dark" ? theme : "light"}
      onChange={pick}
      options={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "night", label: "Night" },
      ]}
    />
  );
}
