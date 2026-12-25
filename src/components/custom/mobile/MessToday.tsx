"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Utensils } from "lucide-react";
import { loadMessMenu, mealItems, messMenuFile } from "@/lib/messMenu";

/**
 * One line on Home for hostellers: the next meal and its first items
 * (critique #13; user: only for hostellers). Reads the menu the Mess page
 * already caches on this device, falling back to the bundled copy; never
 * blocks Home and renders nothing if no menu is available.
 */
const MEALS: Array<{ name: string; until: number }> = [
  { name: "Breakfast", until: 10 },
  { name: "Lunch", until: 15 },
  { name: "Snacks", until: 18 },
  { name: "Dinner", until: 22 },
];

export default function MessToday({ hostelInfo, onOpen }: { hostelInfo: any; onOpen: () => void }) {
  const [line, setLine] = useState<{ meal: string; items: string } | null>(null);

  useEffect(() => {
    let alive = true;
    void loadMessMenu(messMenuFile(hostelInfo)).then((menu) => {
      const now = new Date();
      // After dinner (10 pm) the next meal is tomorrow's breakfast, and the
      // line says so (critique: "Breakfast" late at night was ambiguous).
      const lateNight = now.getHours() >= MEALS[3].until;
      const day = new Date(now);
      if (lateNight) day.setDate(day.getDate() + 1);
      const meal = lateNight ? MEALS[0] : (MEALS.find((m) => now.getHours() < m.until) ?? MEALS[3]);
      const items = mealItems(menu, day, meal.name);
      if (alive && items) setLine({ meal: lateNight ? `Tomorrow's ${meal.name.toLowerCase()}` : meal.name, items });
    });
    return () => {
      alive = false;
    };
  }, [hostelInfo]);

  if (!line) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-12 w-full items-center gap-3 rounded-[12px] border-2 border-border-ink bg-surface px-3 py-2 text-left shadow-brutal-sm brutal-press cursor-pointer"
    >
      <span className="icon-tone icon-tone-apricot flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border-2">
        <Utensils className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-label text-xs font-bold text-text-muted">Mess · {line.meal}</span>
        <span className="block text-sm font-semibold leading-snug text-text-heading">{line.items}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
    </button>
  );
}
