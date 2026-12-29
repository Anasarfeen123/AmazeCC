/** A credit figure from VTOP, or 0 when it is missing or not a number. */
const creditsOf = (half: { credits?: string | number | null } | null | undefined): number => {
  const n = Number(half?.credits);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

type CreditRow = {
  courseCode?: string;
  classId?: string;
  slotName?: string;
  credits?: string | number | null;
};

const baseCode = (code: unknown) =>
  String(code ?? "")
    .replace(/\s*\([LPTJ]\)$/i, "")
    .trim()
    .toUpperCase();

/**
 * What a whole course is worth. VTOP lists each part of a course (theory, lab,
 * project) as its own row with its own credits, the C of that row's "L T P J
 * C", so the parts add up.
 *
 * `rows` are those rows. Grouped courses keep only a theory and a lab half, and
 * a project row lands on top of the theory one, so the halves are used only
 * when no row is known; the course's own figure comes last (past grades).
 */
export function courseCredits(
  course:
    | {
        courseCode?: string;
        theory?: { credits?: string | number | null } | null;
        lab?: { credits?: string | number | null } | null;
        credits?: string | number | null;
      }
    | null
    | undefined,
  rows?: readonly CreditRow[] | null,
): number {
  const code = baseCode(course?.courseCode);
  const parts = new Map<string, number>();
  if (code && Array.isArray(rows)) {
    for (const row of rows) {
      if (baseCode(row?.courseCode) !== code) continue;
      parts.set(row.classId || `${row.courseCode}|${row.slotName ?? ""}`, creditsOf(row));
    }
  }
  const total = [...parts.values()].reduce((sum, n) => sum + n, 0);
  return total || creditsOf(course?.theory) + creditsOf(course?.lab) || creditsOf(course);
}
