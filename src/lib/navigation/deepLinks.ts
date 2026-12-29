/** Short names for /?tab= deep links (manifest shortcuts use these). */
const TAB_ALIASES: Record<string, string> = {
  timetable: "calendar",
  attendance: "calendar",
  // The Calendar page's id before Attendance was split into its own pages;
  // reminders already set on a phone still open it.
  "attendance-calendar": "calendar",
  hostel: "hostel-mess",
  "hostel-overview": "hostel-mess",
  od: "tool-od-hours",
  circulars: "attendance-circulars",
  courses: "academics-courses",
  marks: "academics-courses",
  grades: "academics-grades",
  exams: "academics-schedule",
  // Old or guessable links that have no entry of their own.
  settings: "profile",
  credentials: "profile",
  // "predictor" means grades everywhere since the rename (owner).
  predictor: "tools-marks-predictor",
  "grade-predictor": "tools-marks-predictor",
  "marks-predictor": "tools-marks-predictor",
  "skip-plan": "tools-attendance-predictor",
  curriculum: "academics-curriculum",
  cgpa: "academics-curriculum",
  faculty: "faculty-schedule",
  "free-classrooms": "free-class",
};

/**
 * The registry entry a link names: `?tab=academics&sub=curriculum`,
 * `?tab=academics-curriculum` or a friendly alias. Exported for tests.
 */
export function resolveDeepLink(tab: string | null, sub: string | null, ids: readonly string[]): string | null {
  const has = (id: string) => ids.includes(id);
  const pick = (raw: string) => (has(raw) ? raw : TAB_ALIASES[raw] && has(TAB_ALIASES[raw]) ? TAB_ALIASES[raw] : null);
  if (tab && sub) {
    const parent = TAB_ALIASES[tab] && !has(tab) ? TAB_ALIASES[tab].split("-")[0] : tab;
    const found =
      pick(`${parent}-${sub}`) ??
      pick(`${tab}-${sub}`) ??
      pick(sub) ??
      (parent === "tools" ? pick(`tool-${sub}`) : null);
    if (found) return found;
  }
  if (sub && !tab) return pick(sub);
  return tab ? pick(tab) : null;
}
