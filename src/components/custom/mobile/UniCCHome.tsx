"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, Clock, Fingerprint, MapPin } from "lucide-react";
import { buildAttendanceDayCardsMap, parseAttendanceTime } from "@/lib/attendanceTimetable";
import { formatPercent } from "@/lib/percent";
import { skipAllowance } from "@/lib/attendancePredictor";
import { getTargetAttendancePct } from "@/store/settingsAtoms";
import type { Settings } from "@/store/settingsAtoms";
import type { NormalizedCourse } from "@/types";
import BiometricLogSubpage from "./BiometricLogSubpage";

interface UniCCHomeProps {
  attendanceData: { attendance?: NormalizedCourse[] } | null;
  settings: Settings;
  setActiveTab: (tab: string) => void;
  setActiveAttendanceSubTab?: (sub: string) => void;
  onOpenCourse?: (courseCode: string) => void;
}

const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
type Weekday = (typeof WEEKDAYS)[number];

function todayWeekday(): Weekday {
  const idx = new Date().getDay(); // 0=SUN..6=SAT
  const map: Record<number, Weekday> = { 1: "MON", 2: "TUE", 3: "WED", 4: "THU", 5: "FRI", 6: "SAT" };
  return map[idx] ?? "MON";
}

export function UniCCAttendanceRing({
  pct,
  target,
  oneDecimal = false,
}: {
  pct: number;
  target: number;
  oneDecimal?: boolean;
}) {
  const clamped = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
  const display = formatPercent(clamped, oneDecimal);
  const r = 28;
  const c = 2 * Math.PI * r;
  const dash = c - (clamped / 100) * c;
  const stroke = clamped > target ? "#22c55e" : clamped === target ? "#eab308" : "#ef4444";

  return (
    <div className="flex shrink-0 flex-col items-center">
      <div
        role="meter"
        aria-label="Attendance"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${display}%, target ${target}%`}
        className="relative flex h-[72px] w-[72px] items-center justify-center"
      >
        <svg className="h-[72px] w-[72px] -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-neutral-200 dark:text-neutral-800"
          />
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dash}
          />
        </svg>
        <span className="absolute text-sm font-bold tabular-nums text-text-heading">{display}%</span>
      </div>
      <span className="mt-1 text-[11px] font-medium text-text-muted">Attendance</span>
    </div>
  );
}

/**
 * Minimalist UniCC-inspired Home screen:
 * - Attendance | Calendar sub-tab bar
 * - Centered "Weekly Attendance" title + MON..FRI/SAT weekday pills
 * - Clean subject cards with circular attendance ring and bunk/recovery line
 */
export default function UniCCHome({
  attendanceData,
  settings,
  setActiveTab,
  setActiveAttendanceSubTab,
  onOpenCourse,
}: UniCCHomeProps) {
  const courses = useMemo<NormalizedCourse[]>(
    () => (Array.isArray(attendanceData?.attendance) ? attendanceData.attendance : []),
    [attendanceData],
  );
  const [selectedDay, setSelectedDay] = useState<Weekday>(() => todayWeekday());
  const [showBiometric, setShowBiometric] = useState(false);

  const dayCardsMap = useMemo(() => buildAttendanceDayCardsMap(courses, undefined, "SAT"), [courses]);

  const visibleDays = useMemo<Weekday[]>(() => {
    const satCount = dayCardsMap["SAT"]?.length ?? 0;
    return satCount > 0 ? [...WEEKDAYS] : ["MON", "TUE", "WED", "THU", "FRI"];
  }, [dayCardsMap]);

  const activeDay = visibleDays.includes(selectedDay) ? selectedDay : visibleDays[0];
  const cards = useMemo(() => dayCardsMap[activeDay] ?? [], [dayCardsMap, activeDay]);
  const targetPct = getTargetAttendancePct(settings.targetAttendance);
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const isToday = new Date().getDay() !== 0 && activeDay === todayWeekday();

  if (showBiometric) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-4">
        <BiometricLogSubpage onBack={() => setShowBiometric(false)} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      {/* Attendance | Calendar sub-tab bar */}
      <div className="grid grid-cols-2 border-b border-border-muted bg-surface">
        <button
          type="button"
          className="h-11 bg-blue-600 text-sm font-semibold text-white transition-colors"
          aria-current="page"
        >
          Attendance
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveAttendanceSubTab?.("calendar");
            setActiveTab("calendar");
          }}
          className="h-11 text-sm font-medium text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          Calendar
        </button>
      </div>

      {/* Weekly Attendance header & weekday selector */}
      <div className="px-4 pt-6">
        <div className="flex items-center justify-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <CalendarIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-bold tracking-tight text-text-heading">Weekly Attendance</h2>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Weekday">
          {visibleDays.map((day) => {
            const active = day === activeDay;
            return (
              <button
                key={day}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onKeyDown={(event) => {
                  const index = visibleDays.indexOf(day);
                  let next: number;
                  if (event.key === "ArrowRight") next = (index + 1) % visibleDays.length;
                  else if (event.key === "ArrowLeft") next = (index - 1 + visibleDays.length) % visibleDays.length;
                  else if (event.key === "Home") next = 0;
                  else if (event.key === "End") next = visibleDays.length - 1;
                  else return;
                  event.preventDefault();
                  setSelectedDay(visibleDays[next]);
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                }}
                onClick={() => setSelectedDay(day)}
                className={`min-w-[54px] rounded-lg border px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-border-muted bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Subject cards grid */}
        {cards.length === 0 ? (
          <div className="mt-6 rounded-xl border border-border-muted bg-surface p-8 text-center">
            <p className="text-sm font-medium text-text-secondary">No classes scheduled for {activeDay}.</p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, idx) => {
              const raw = (card as any).course ?? card;
              const attended = Number(raw.attendedClasses ?? raw.attended ?? 0);
              const total = Number(raw.totalClasses ?? raw.total ?? 0);
              const pct = total > 0 ? (attended / total) * 100 : 0;
              const isLab =
                String(raw.courseType ?? raw.type ?? "")
                  .toUpperCase()
                  .includes("LAB") || /^L\d/i.test(String(card.slot || raw.slot || ""));
              const allowance = skipAllowance({ attended, total, left: 0, isLab, target: targetPct });
              const ratio = targetPct / 100;
              const need =
                pct < targetPct && ratio > 0 && ratio < 1
                  ? Math.max(1, Math.ceil((ratio * total - attended) / ((1 - ratio) * (isLab ? 2 : 1))))
                  : 0;
              const bunk = allowance.canSkip;
              const title = raw.courseTitle || raw.title || "Course";
              const code = raw.courseCode || "";
              const slot = card.slot || raw.slot || "";
              const venue = card.venue || raw.venue || "";
              const time = card.time || "";
              const faculty = raw.faculty || "";
              const [startRaw, endRaw] = time.split(/[–-]/).map((s: string) => s.trim());
              const startMin = startRaw ? parseAttendanceTime(startRaw) : NaN;
              const endMin = endRaw ? parseAttendanceTime(endRaw) : NaN;
              const isLive =
                isToday &&
                Number.isFinite(startMin) &&
                Number.isFinite(endMin) &&
                nowMinutes >= startMin &&
                nowMinutes <= endMin;

              const statusText =
                pct < targetPct
                  ? `Need to attend ${need} more ${isLab ? (need === 1 ? "lab" : "labs") : need === 1 ? "class" : "classes"} to reach ${targetPct}%.`
                  : bunk === 0
                    ? "You are on the edge! Attend the next class."
                    : `Can miss ${bunk} ${isLab ? (bunk === 1 ? "lab" : "labs") : bunk === 1 ? "class" : "classes"} and stay above ${targetPct}%.`;

              const statusTone =
                pct < targetPct
                  ? "text-rose-600 dark:text-rose-400"
                  : bunk === 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400";

              return (
                <button
                  key={`${code}-${slot}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (code && onOpenCourse) onOpenCourse(code);
                    else setActiveTab("academics");
                  }}
                  className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left transition-colors hover:bg-surface-hover ${
                    isLive ? "border-amber-500/70 bg-amber-500/5 dark:border-amber-400/60" : "border-border-muted"
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="break-words text-base font-bold leading-snug text-text-heading">{title}</h3>
                      {slot ? <p className="text-xs font-medium text-text-muted">{slot}</p> : null}
                      {venue ? (
                        <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                          <span className="truncate">{venue}</span>
                        </p>
                      ) : null}
                      {time ? (
                        <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                          <span>{time}</span>
                        </p>
                      ) : null}
                      {faculty ? (
                        <p className="truncate text-xs text-text-secondary">
                          <span className="text-text-muted">Faculty: </span>
                          {faculty}
                        </p>
                      ) : null}
                      <p className="text-xs font-semibold text-text-primary">
                        Classes Attended: {attended}/{total}
                      </p>
                    </div>
                    <UniCCAttendanceRing pct={pct} target={targetPct} oneDecimal={settings.decimalValues} />
                  </div>
                  <p className={`mt-3 text-xs font-medium ${statusTone}`}>{statusText}</p>
                </button>
              );
            })}
          </div>
        )}

        {/* Biometric Data button */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setShowBiometric(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            Show Biometric Data
          </button>
        </div>
      </div>
    </div>
  );
}
