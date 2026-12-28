/**
 * Credits earned towards the degree, as every screen shows it: graded
 * credits plus the non-graded requirement (VTOP reports them separately).
 * Home used graded only while the sidebar, grades modal and curriculum
 * added both, so the demo showed 42.5 on Home and 47.5 in the sidebar.
 * Returns null when nothing is known.
 */
export function totalCreditsEarned(
  cgpa: { creditsEarned?: string | number | null; nonGradedRequirement?: string | number | null } | null | undefined,
): number | null {
  if (!cgpa || cgpa.creditsEarned === undefined || cgpa.creditsEarned === null || cgpa.creditsEarned === "")
    return null;
  const graded = Number(cgpa.creditsEarned);
  if (!Number.isFinite(graded)) return null;
  const nonGraded = Number(cgpa.nonGradedRequirement ?? 0);
  return graded + (Number.isFinite(nonGraded) ? nonGraded : 0);
}

/** A credit figure from VTOP, or 0 when it is missing or not a number. */
const creditsOf = (half: { credits?: string | number | null } | null | undefined): number => {
  const n = Number(half?.credits);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * What a whole course is worth. VTOP lists a theory-and-lab course as two
 * rows, each with its own credits, so the halves add up: the course list
 * showed the theory half alone (a 4-credit course as 2 or 3).
 * The course's own figure is used when neither half has one (past grades).
 */
export function courseCredits(
  course:
    | {
        theory?: { credits?: string | number | null } | null;
        lab?: { credits?: string | number | null } | null;
        credits?: string | number | null;
      }
    | null
    | undefined,
): number {
  return creditsOf(course?.theory) + creditsOf(course?.lab) || creditsOf(course);
}
