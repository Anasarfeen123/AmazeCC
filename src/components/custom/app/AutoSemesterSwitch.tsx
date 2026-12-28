"use client";

import { useEffect, useRef, useState } from "react";
import { useAtomValue } from "jotai";
import { X } from "lucide-react";
import config from "../../../../config.json";
import { settingsAtom } from "@/store";
import { formatSemesterName } from "@/lib/formatSemesterName";
import { archiveSemester, autoSwitchTarget, markAutoSwitched } from "@/lib/semesterRollover";

/**
 * Moves the app to the new semester when one starts, without asking.
 *
 * Replaces three prompts that all asked the same question (a sheet, a Home
 * notice and a floating bar). Runs once per term: a student who goes back to
 * an older semester afterwards stays there. Last term's attendance and marks
 * are kept first, in the same place the past-semester backfill writes.
 */
export default function AutoSemesterSwitch({
  enabled,
  onSwitch,
}: {
  enabled: boolean;
  onSwitch: (semesterId: string) => unknown;
}) {
  const current = useAtomValue(settingsAtom).currSemesterID;
  const started = useRef(false);
  const [movedTo, setMovedTo] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || started.current) return;
    const tryMove = () => {
      if (started.current || !navigator.onLine) return;
      const target = autoSwitchTarget(current, config.semesterIDs, new Date());
      if (!target || !current) return;
      started.current = true;
      archiveSemester(current);
      markAutoSwitched(target);
      setMovedTo(target);
      void onSwitch(target);
    };
    tryMove();
    // Opened offline: move when the connection is back.
    window.addEventListener("online", tryMove);
    return () => window.removeEventListener("online", tryMove);
  }, [enabled, current, onSwitch]);

  useEffect(() => {
    if (!movedTo) return;
    const id = window.setTimeout(() => setMovedTo(null), 8000);
    return () => window.clearTimeout(id);
  }, [movedTo]);

  if (!movedTo) return null;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-[55] flex justify-center px-3 md:bottom-6"
    >
      <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-[14px] border-2 border-border-ink bg-surface py-1 pl-3.5 pr-1 text-sm text-text-primary shadow-brutal-sm">
        <p>
          <strong className="text-text-heading">{formatSemesterName(movedTo)}</strong> has started, so you&apos;re on it
          now. Last semester is still in the semester menu.
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={() => setMovedTo(null)}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-text-muted"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
