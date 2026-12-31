import { getTypedStorageItem } from "@/lib/storage";

export function loadFrozenPastSemesters(allGradesData: any) {
  let pastSemesters: string[] = [];
  if (Array.isArray(allGradesData?.grades)) {
    pastSemesters = allGradesData.grades
      .map((sem: any) => sem.semesterSubId || sem.semSubId || sem.semesterId)
      .filter(Boolean);
  } else {
    pastSemesters = Object.keys(allGradesData?.grades ?? {});
  }

  // Marks can be published before grades, so the grade index is incomplete.
  // Include cached terms independently of whether VTOP has released results.
  const semesterIds = new Set(pastSemesters);
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        const match = /^frozen_(?:att|marks)_(.+)$/.exec(key ?? "");
        if (match) semesterIds.add(match[1]);
      }
    } catch {
      // The supplied grade index still works when browser storage is blocked.
    }
  }

  const frozenData: Record<string, { attendance: any; marks: any }> = {};

  for (const semId of semesterIds) {
    if (semId === "Current" || semId === "curriculum" || semId === "effectiveGrades") continue;

    const attKey = `frozen_att_${semId}`;
    const marksKey = `frozen_marks_${semId}`;

    const attData = getTypedStorageItem(attKey as any);
    const marksData = getTypedStorageItem(marksKey as any);

    if (attData || marksData) {
      try {
        frozenData[semId] = {
          attendance: attData || null,
          marks: marksData || null,
        };
      } catch (e) {
        console.error(`Failed to parse frozen data for ${semId}`);
      }
    }
  }

  return frozenData;
}
