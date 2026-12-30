"use client";

import { useMemo, useState } from "react";
import { ChevronRight, GraduationCap } from "lucide-react";
import { useAtomValue } from "jotai";
import BottomSheet from "../shared/BottomSheet";
import { publishedBoundaries, toneForGrade } from "@/lib/latestGradeHistory";
import { PRIMARY_BUTTON, TONE_TEXT } from "@/lib/latestUiTokens";
import { settingsAtom } from "@/store/settingsAtoms";
import type { GradeRange } from "@/types/data/allgrades";
import GradeMeterGauge, { ladderSegments } from "./marks-predictor/LatestGradeMeterGauge";

export interface PastGrade {
  title: string;
  code: string;
  semester: string;
  grade: string;
  /** VTOP's final total out of 100; null when it published none. */
  total: number | null;
  range?: GradeRange;
}

/**
 * The Grade predictor's sheet for a finished subject: the same meter, showing
 * the published grade and total on the cut-offs VTOP used that semester.
 */
export default function PastGradeSheet({
  course,
  onClose,
  onOpenDetails,
}: {
  course: PastGrade;
  onClose: () => void;
  onOpenDetails: () => void;
}) {
  const boundaries = useMemo(() => publishedBoundaries(course.range), [course.range]);
  const segments = useMemo(() => ladderSegments(boundaries ?? []), [boundaries]);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const selected = segments.find((s) => s.grade === selectedGrade);
  const compactFBand = useAtomValue(settingsAtom).predictorCompactFBand ?? true;
  const tone = TONE_TEXT[toneForGrade(course.grade)] ?? "text-text-heading";

  return (
    <BottomSheet
      onClose={onClose}
      overlayId="past-grade"
      placement="bottom-center"
      maxWidth="max-w-md"
      title={course.title}
      subtitle={`${course.code} · ${course.semester}`}
      icon={<GraduationCap className="w-4 h-4" />}
      accent="bg-secondary border-border-ink text-secondary-foreground"
    >
      <div className="space-y-4 px-1 pt-1" onClick={() => setSelectedGrade(null)}>
        {boundaries && course.total !== null ? (
          <>
            <div data-private="marks">
              <GradeMeterGauge
                prediction={{ optimalGrade: course.grade, currentStandingPct: course.total, boundaries }}
                publishedGrade={course.grade}
                classStats={null}
                segments={segments}
                selectedGrade={selectedGrade}
                onSelectGrade={setSelectedGrade}
                compactFBand={compactFBand}
              />
            </div>
            <p className="min-h-6 text-center text-xs font-semibold text-text-muted">
              {selected ? (
                <>
                  <span className={TONE_TEXT[toneForGrade(selected.grade)]}>{selected.grade} grade</span> ·{" "}
                  {selected.from}–{selected.to} marks
                </>
              ) : (
                "Tap a band for its grade range"
              )}
            </p>
          </>
        ) : (
          <div data-private="marks" className="py-4 text-center">
            <p className={`font-display text-6xl font-bold leading-none ${tone}`}>{course.grade}</p>
            {course.total !== null ? (
              <p className="mt-3 text-sm font-semibold text-text-muted tabular-nums">{course.total} / 100</p>
            ) : null}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenDetails}
          className={`w-full justify-center cursor-pointer ${PRIMARY_BUTTON}`}
        >
          Open full details
          <ChevronRight className="w-4 h-4" />
        </button>
        <p className="text-center text-xs text-text-muted">
          {boundaries ? "Final grade and cut-offs from VTOP." : "Final grade from VTOP."}
        </p>
      </div>
    </BottomSheet>
  );
}
