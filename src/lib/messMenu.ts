import { getAssetPath } from "./utils";
import { getTypedStorageItem } from "./storage";
import type { PlannedReminder } from "./reminders";

export type MessRow = Record<string, unknown>;

/** The menu file for a hosteller: men's or women's hostel, and veg, non-veg or special. */
export function messMenuFile(hostelInfo: { gender?: unknown; messInfo?: unknown } | null | undefined): string {
  const g = String(hostelInfo?.gender || "").toLowerCase() === "female" ? "W" : "M";
  const t = String(hostelInfo?.messInfo || "").toUpperCase();
  const k = t.startsWith("NON") ? "N" : t.startsWith("SPECIAL") ? "S" : "V";
  return `VITC-${g}-${k}.json`;
}

/** The menu the Mess page saved on this device, or the copy that comes with the app. */
export async function loadMessMenu(file: string): Promise<MessRow[]> {
  const saved = getTypedStorageItem(file as any) as { list?: MessRow[] } | null;
  if (saved?.list?.length) return saved.list;
  try {
    const res = await fetch(getAssetPath(`/data/mess/${file}`));
    return (await res.json())?.list ?? [];
  } catch {
    return [];
  }
}

export const getCurrentWeekOfMonth = (d: Date = new Date()): number => {
  const day = d.getDate();
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4;
};

// Smart menu parser: filters items for current week & removes week qualifiers
export const getSmartMenuText = (rawText: string, weekNum: number): string => {
  if (!rawText || typeof rawText !== "string" || rawText.trim() === "" || rawText === "No items listed.") {
    return "No items listed.";
  }

  const lines = rawText.split("\n");
  const resultLines: string[] = [];

  lines.forEach((line) => {
    const l = line.trim();
    if (!l) return;

    if (l.includes("/") && /\bweek/i.test(l)) {
      const candidates = l.split("/");
      let activeCandidate = "";

      for (const cand of candidates) {
        const c = cand.trim();
        const weekMatch = c.match(/\b(?:weeks?|w)\s*[:\(\[]?\s*([\d\s&,and]+)[\)\]]?/i);
        if (weekMatch) {
          const numbers = weekMatch[1].match(/\d+/g)?.map(Number) || [];
          if (numbers.includes(weekNum)) {
            activeCandidate = c
              .replace(/\s*\([^)]*week[^)]*\)/gi, "")
              .replace(/\s*\[[^\]]*week[^\]]*\]/gi, "")
              .replace(/\s*weeks?\s*[\d\s&,and]+/gi, "")
              .trim();
            break;
          }
        } else {
          if (!activeCandidate) {
            activeCandidate = c;
          }
        }
      }

      if (activeCandidate) {
        const cleanCand = activeCandidate.replace(/\/+$/, "").trim();
        if (cleanCand) resultLines.push(cleanCand);
      }
    } else {
      const weekMatch = l.match(/\b(?:weeks?)\s*[:\(\[]?\s*([\d\s&,and]+)[\)\]]?/i);
      if (weekMatch) {
        const numbers = weekMatch[1].match(/\d+/g)?.map(Number) || [];
        if (numbers.length > 0 && !numbers.includes(weekNum)) {
          return;
        }
      }

      const clean = l
        .replace(/\s*\([^)]*week[^)]*\)/gi, "")
        .replace(/\s*\[[^\]]*week[^\]]*\]/gi, "")
        .replace(/\/+$/, "")
        .trim();
      if (clean) resultLines.push(clean);
    }
  });

  return resultLines.length > 0 ? resultLines.join("\n") : rawText.replace(/\s*\([^)]*week[^)]*\)/gi, "").trim();
};

/** The first dishes of one meal on one day, e.g. "Phulka + Dal · White Rice + Sambar". */
export function mealItems(menu: MessRow[], day: Date, meal: string, count = 2): string {
  const name = day.toLocaleDateString("en-US", { weekday: "long" });
  const raw = menu.find((r) => String(r?.Day) === name)?.[meal];
  if (!raw) return "";
  return getSmartMenuText(String(raw), getCurrentWeekOfMonth(day))
    .split("\n")
    .map((l) => l.replace(/^\d+\.\s*/, "").trim())
    .filter((l) => l && l !== "No items listed.")
    .slice(0, count)
    .join(" · ");
}

const MEAL_TIMES = [
  { meal: "Lunch", hour: 12 },
  { meal: "Dinner", hour: 19 },
];

/** Lunch and dinner for the next week. Shorter than class reminders: the menu can change. */
export function messReminders(menu: MessRow[], now = new Date(), days = 7): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    for (const { meal, hour } of MEAL_TIMES) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour);
      const items = mealItems(menu, at, meal, 3);
      if (at <= now || !items) continue;
      out.push({
        at,
        title: `${meal} at the mess`,
        body: items.length > 300 ? `${items.slice(0, 299)}…` : items,
        url: "/?tab=hostel-mess",
        tag: `mess-${at.getTime()}`,
      });
    }
  }
  return out;
}
