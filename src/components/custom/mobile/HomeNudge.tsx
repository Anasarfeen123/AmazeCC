"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { usePwaInstall } from "@/lib/pwaInstall";
import { formatSemesterName } from "@/lib/formatSemesterName";
import { semesterIdForDate } from "@/lib/semesterDate";

/**
 * One small, dismissible notice at the top of Home (user: "small
 * notifications … if dismissed, remain dismissed for some days"):
 *
 * - semester: viewing a semester other than the current one -> Switch.
 * - install: the browser offers "add to home screen" (or iPhone Safari,
 *   which never offers it) -> Install / how-to.
 *
 * - next-semester: the selected term differs from the term inferred from
 *   today's month and year -> Switch to that term / Not now.
 *
 * At most one shows, in that order. Dismissing hides that notice for its
 * number of days (localStorage, this device only).
 */
type NudgeId = "next-semester" | "semester" | "install";
const SNOOZE_DAYS: Record<NudgeId, number> = { "next-semester": 3, semester: 3, install: 14 };
const key = (id: NudgeId) => `amazecc.nudge.${id}`;

function snoozed(id: NudgeId): boolean {
  try {
    const until = Number(localStorage.getItem(key(id)));
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function snooze(id: NudgeId) {
  try {
    localStorage.setItem(key(id), String(Date.now() + SNOOZE_DAYS[id] * 86_400_000));
  } catch {}
}

function isStandalone(): boolean {
  try {
    return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  } catch {
    return false;
  }
}

/** Firefox for Android installs from its own menu and never fires the install prompt. */
function isAndroidFirefox(): boolean {
  const ua = navigator.userAgent;
  return /Android/.test(ua) && /Firefox\//.test(ua);
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

export default function HomeNudge({
  semesterIds,
  currentSemesterId = null,
  viewingSemesterId,
  onSwitchSemester,
}: {
  semesterIds?: string[];
  /** Compatibility for older call sites that do not pass the semester list. */
  currentSemesterId?: string | null;
  viewingSemesterId: string | null;
  onSwitchSemester: (id: string) => void;
}) {
  const { canInstall, promptInstall } = usePwaInstall();
  // Client-only checks; decided after mount so the server HTML matches.
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState<Record<NudgeId, boolean>>({
    "next-semester": true,
    semester: true,
    install: true,
  });
  const [ios, setIos] = useState(false);
  const [firefox, setFirefox] = useState(false);
  const [latestSemesterId, setLatestSemesterId] = useState<string | null>(null);
  useEffect(() => {
    setHidden({
      "next-semester": snoozed("next-semester"),
      semester: snoozed("semester"),
      install: snoozed("install") || isStandalone(),
    });
    setIos(isIosSafari());
    setFirefox(isAndroidFirefox());
    const inferredId = semesterIds ? semesterIdForDate(new Date()) : currentSemesterId;
    setLatestSemesterId(
      semesterIds ? (inferredId && semesterIds.includes(inferredId) ? inferredId : null) : inferredId,
    );
    setReady(true);
  }, [semesterIds, currentSemesterId]);
  if (!ready) return null;

  const dismiss = (id: NudgeId) => {
    snooze(id);
    setHidden((h) => ({ ...h, [id]: true }));
  };

  let id: NudgeId | null = null;
  if (semesterIds && !hidden["next-semester"] && latestSemesterId && viewingSemesterId !== latestSemesterId)
    id = "next-semester";
  else if (
    !semesterIds &&
    !hidden.semester &&
    latestSemesterId &&
    viewingSemesterId &&
    viewingSemesterId !== latestSemesterId
  )
    id = "semester";
  else if (!hidden.install && (canInstall || ios || firefox)) id = "install";
  if (!id) return null;

  const text =
    id === "next-semester"
      ? `Switch to ${formatSemesterName(latestSemesterId!)}?`
      : id === "semester"
        ? `You're viewing ${formatSemesterName(viewingSemesterId!)}.`
        : canInstall
          ? "Add AmazeCC to your home screen."
          : firefox
            ? "Install AmazeCC: tap ⋮ in Firefox, then Install."
            : "Add to Home Screen: tap Share, then Add to Home Screen.";
  const action =
    id === "next-semester" ? (
      <>
        <button
          type="button"
          onClick={() => {
            dismiss("next-semester");
            onSwitchSemester(latestSemesterId!);
          }}
          className="min-h-11 min-w-0 max-w-full [overflow-wrap:anywhere] rounded-[8px] border-2 border-border-ink bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground cursor-pointer"
        >
          Switch to {formatSemesterName(latestSemesterId!)}
        </button>
        <button
          type="button"
          onClick={() => dismiss("next-semester")}
          className="min-h-11 min-w-0 max-w-full [overflow-wrap:anywhere] rounded-[8px] px-2 py-1 text-xs font-semibold text-text-muted hover:bg-surface-secondary cursor-pointer"
        >
          Not now
        </button>
      </>
    ) : id === "semester" ? (
      <button
        type="button"
        onClick={() => {
          dismiss("semester");
          onSwitchSemester(latestSemesterId!);
        }}
        className="min-h-11 min-w-0 max-w-full [overflow-wrap:anywhere] rounded-[8px] border-2 border-border-ink bg-primary px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-primary-foreground cursor-pointer"
      >
        Switch to {formatSemesterName(latestSemesterId!)}
      </button>
    ) : canInstall ? (
      <button
        type="button"
        onClick={async () => {
          const ok = await promptInstall();
          if (ok) dismiss("install");
        }}
        className="min-h-11 min-w-0 max-w-full [overflow-wrap:anywhere] rounded-[8px] border-2 border-border-ink bg-primary px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-primary-foreground cursor-pointer"
      >
        Install
      </button>
    ) : null;

  return (
    <div
      role="status"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 rounded-[12px] border-2 border-border-ink bg-surface p-2 shadow-brutal-sm"
    >
      <p className="min-w-0 self-center px-1 py-1 text-sm leading-snug text-text-primary [overflow-wrap:anywhere]">
        {text}
      </p>
      <button
        type="button"
        onClick={() => dismiss(id!)}
        aria-label={`Dismiss for ${SNOOZE_DAYS[id]} days`}
        title={`Hide for ${SNOOZE_DAYS[id]} days`}
        className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-text-muted hover:bg-surface-secondary cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      {action && <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-2 px-1 pt-1">{action}</div>}
    </div>
  );
}
