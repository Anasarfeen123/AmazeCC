import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BookOpen } from "lucide-react";
import { currentRow, shownRow, type NavLocation } from "@/lib/navigation/currentRow";
import { ALL_FEATURES } from "@/lib/featureSwitches";
import { getModuleRegistry } from "@/lib/navigation/registry";
import SidebarRows, { type SidebarRow } from "@/components/custom/header/SidebarRows";

const rowsWith = (shownFeatures: typeof ALL_FEATURES) => {
  const registry = getModuleRegistry({ selectTab: () => {}, residentialStatus: "hosteller", shownFeatures });
  return {
    registry,
    top: new Set(registry.filter((e) => e.surfaces.sidebar === true).map((e) => e.id)),
    inside: new Set(registry.filter((e) => e.surfaces.sidebar === "drill-in").map((e) => e.id)),
  };
};
const { registry } = rowsWith(ALL_FEATURES);

describe("currentRow", () => {
  const pages: NavLocation[] = [
    { tab: "home" },
    { tab: "calendar" },
    { tab: "od" },
    { tab: "circulars" },
    { tab: "predictor" },
    { tab: "payments" },
    { tab: "libraries" },
    { tab: "events" },
    { tab: "clubs" },
    { tab: "community" },
    { tab: "free-class" },
    { tab: "faculty-schedule" },
    { tab: "friend-finder" },
    { tab: "paper-scanner" },
    { tab: "student-report" },
    { tab: "profile" },
    { tab: "about" },
    { tab: "feedback" },
    { tab: "more" },
    { tab: "cabshare" },
    ...["courses-simplified", "grades", "schedule", "curriculum", "cgpa-predictor"].map((academicsSub) => ({
      tab: "academics",
      academicsSub,
    })),
    ...["overview", "qbank", "social", "cabshare", "tasks", "marks-predictor", "attendance-predictor"].map(
      (toolsSub) => ({ tab: "tools", toolsSub }),
    ),
    ...["overview", "mess", "laundry", "leave", "counselling"].map((hostelSub) => ({ tab: "hostel", hostelSub })),
  ];

  it.each(pages.map((p) => [Object.values(p).join("/"), p] as const))("%s has a row in the sidebar", (_name, page) => {
    // With every switched feature on, and with all of them hidden.
    for (const shown of [ALL_FEATURES, []]) {
      const { top, inside } = rowsWith(shown);
      const { row, child } = shownRow(currentRow(page), shown);
      expect(top.has(row)).toBe(true);
      if (child) expect(inside.has(child)).toBe(true);
    }
  });

  it("puts pages without a row under the page they belong to", () => {
    expect(currentRow({ tab: "od" })).toEqual({ row: "calendar" });
    expect(currentRow({ tab: "more" })).toEqual({ row: "tools", child: "tools-social" });
    expect(currentRow({ tab: "tools", toolsSub: "attendance-predictor" }).row).toBe("tools-attendance-predictor");
  });
});

it("gives every sidebar page its own icon", () => {
  const icons = registry.filter((e) => e.surfaces.sidebar === true).map((e) => e.icon);
  expect(new Set(icons).size).toBe(icons.length);
});

describe("SidebarRows", () => {
  const onSelect = vi.fn();
  const row = (id: string, children?: SidebarRow[]): SidebarRow => ({
    id,
    label: id,
    icon: BookOpen,
    onSelect,
    children,
  });
  const rows = [row("Calendar"), row("Academics", [row("Marks"), row("Exams")])];

  function List({ start = null as string | null }) {
    const [open, setOpen] = useState(start);
    return (
      <SidebarRows
        rows={rows}
        current={{ row: "Academics", child: "Exams" }}
        openSection={open}
        onSectionClick={(r) => setOpen(open === r.id ? null : r.id)}
      />
    );
  }

  it("highlights the page while its section is open, the section when folded", () => {
    render(<List start="Academics" />);
    const current = () => screen.getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "page");
    expect(current().map((b) => b.textContent)).toEqual(["Exams"]);
    // Opening a section never hides the other pages.
    expect(screen.getByRole("button", { name: "Calendar" })).toBeTruthy();
    const section = screen.getByRole("button", { name: "Academics" });
    expect(section.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(section);
    expect(section.getAttribute("aria-expanded")).toBe("false");
    expect(current().map((b) => b.textContent)).toEqual(["Academics"]);
  });
});
