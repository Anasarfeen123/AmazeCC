import type { SwitchedFeature } from "@/lib/featureSwitches";

/**
 * Which sidebar row is "you are here". One place decides it, so every page
 * marks exactly one row, including pages with no row of their own (On-duty
 * and circulars belong to Calendar, Social to Tools).
 */
export type NavLocation = {
  tab: string;
  academicsSub?: string;
  toolsSub?: string;
  hostelSub?: string;
};

/** `row` is a top-level sidebar entry; `child` a page inside its section. */
export type CurrentRow = { row: string; child?: string };

const ACADEMICS_CHILD: Record<string, string> = {
  grades: "academics-grades",
  schedule: "academics-schedule",
  curriculum: "academics-curriculum",
  "cgpa-predictor": "academics-curriculum",
};

/** Tabs shown under another page's row. */
const TAB_ROW: Record<string, CurrentRow> = {
  od: { row: "calendar" },
  circulars: { row: "calendar" },
  predictor: { row: "tools-attendance-predictor" },
  more: { row: "tools", child: "tools-social" },
  cabshare: { row: "tools", child: "tools-cabshare" },
  feedback: { row: "about" },
};

export function currentRow({ tab, academicsSub, toolsSub, hostelSub }: NavLocation): CurrentRow {
  if (tab === "academics") {
    return { row: "academics", child: ACADEMICS_CHILD[academicsSub ?? ""] ?? "academics-courses" };
  }
  if (tab === "hostel") return { row: "hostel", child: `hostel-${hostelSub || "overview"}` };
  if (tab === "tools") {
    if (toolsSub === "attendance-predictor") return { row: "tools-attendance-predictor" };
    if (toolsSub === "free-class") return { row: "free-class" };
    return { row: "tools", child: `tools-${toolsSub || "overview"}` };
  }
  return TAB_ROW[tab] ?? { row: tab };
}

/** Hidden features have no row; an old link to one marks the closest page. */
const STAND_IN: Record<string, { feature: SwitchedFeature; at: CurrentRow }> = {
  clubs: { feature: "clubs", at: { row: "events" } },
  "tools-social": { feature: "social", at: { row: "tools", child: "tools-overview" } },
  "tools-cabshare": { feature: "cabshare", at: { row: "tools", child: "tools-overview" } },
};

export function shownRow(at: CurrentRow, shown: readonly SwitchedFeature[]): CurrentRow {
  const standIn = STAND_IN[at.child ?? at.row];
  return standIn && !shown.includes(standIn.feature) ? standIn.at : at;
}
