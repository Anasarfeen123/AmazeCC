import { describe, expect, it } from "vitest";
import { mealItems, messMenuFile, messReminders } from "@/lib/messMenu";

const menu = [
  {
    Day: "Friday",
    Lunch: "1. Phulka + Dal (Weeks 1 & 3) / Phulka + Paneer (Weeks 2 & 4)\n2. White Rice",
    Dinner: "1. Dosa",
  },
];

describe("mess menu", () => {
  it("picks the menu file and the dishes of that week", () => {
    expect(messMenuFile({ gender: "Female", messInfo: "NON VEG" })).toBe("VITC-W-N.json");
    expect(messMenuFile({})).toBe("VITC-M-V.json");
    expect(mealItems(menu, new Date(2026, 11, 25), "Lunch")).toBe("Phulka + Paneer · White Rice");
    expect(mealItems(menu, new Date(2026, 11, 24), "Lunch")).toBe("");
  });

  it("reminds before lunch and dinner, only for what is still to come", () => {
    const plan = messReminders(menu, new Date(2026, 11, 25, 13, 0), 7);
    expect(plan.map((r) => [r.title, r.at, r.body])).toEqual([
      ["Dinner at the mess", new Date(2026, 11, 25, 19, 0), "Dosa"],
    ]);
  });
});
