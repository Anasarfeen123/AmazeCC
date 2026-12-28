import { semesterIdForDate } from "./semesterDate";

/** Moving to a new semester: when to do it, and keeping last term's data. */

const DONE_KEY = "semester_auto_switched";

/**
 * The semester to move a student to by itself, or null to leave them alone.
 *
 * Only ever forwards, and only once per term, so going back to an older
 * semester sticks. Summer is left to the student: most don't take courses
 * then, and moving them would empty their app.
 */
export function autoSwitchTarget(
  current: string | null | undefined,
  known: readonly string[],
  now: Date,
  store: Pick<Storage, "getItem"> = localStorage,
): string | null {
  const target = semesterIdForDate(now);
  if (!current || !target || target.endsWith("07")) return null;
  const from = known.indexOf(current);
  if (from === -1 || from >= known.indexOf(target)) return null;
  try {
    // Storage blocked: we could not remember it, so never move on our own.
    if (store.getItem(DONE_KEY) === target) return null;
  } catch {
    return null;
  }
  return target;
}

export function markAutoSwitched(semesterId: string, store: Pick<Storage, "setItem"> = localStorage): void {
  try {
    store.setItem(DONE_KEY, semesterId);
  } catch {}
}

/**
 * Keep the outgoing term's attendance and marks in the same `frozen_*` keys
 * the past-semester backfill writes, so grade history and the student report
 * have them without another VTOP round trip. Never overwrites an existing
 * snapshot.
 */
export function archiveSemester(
  semesterId: string,
  store: Pick<Storage, "getItem" | "setItem"> = localStorage,
): { attendance: boolean; marks: boolean } {
  const out = { attendance: false, marks: false };
  const copy = (from: string, to: string, hasRows: (v: any) => boolean) => {
    if (store.getItem(to) !== null) return false;
    const raw = store.getItem(from);
    if (!raw) return false;
    try {
      if (!hasRows(JSON.parse(raw))) return false;
    } catch {
      return false;
    }
    store.setItem(to, raw);
    return true;
  };
  out.attendance = copy(
    "attendance",
    `frozen_att_${semesterId}`,
    (v) => Array.isArray(v?.attendance) && v.attendance.length > 0,
  );
  out.marks = copy("marks", `frozen_marks_${semesterId}`, (v) => Array.isArray(v?.courses) && v.courses.length > 0);
  return out;
}
