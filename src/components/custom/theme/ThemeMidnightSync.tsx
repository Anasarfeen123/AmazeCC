"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

export default function ThemeMidnightSync() {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!theme) return;
    document.documentElement.classList.toggle("night", theme === "dark" || theme === "midnight" || theme === "night");
    if (theme === "midnight" || theme === "night") setTheme("dark");
  }, [theme, setTheme]);

  return null;
}
