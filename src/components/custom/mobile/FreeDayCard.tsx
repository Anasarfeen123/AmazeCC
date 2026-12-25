"use client";

import { ArrowRight, CalendarDays, Coffee, DoorOpen, PenLine, Sun } from "lucide-react";
import { TONE_ICON_TILE } from "@/lib/uiTokens";

const ACTION =
  "flex min-h-12 min-w-0 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-bold text-text-heading hover:bg-surface-secondary";

const KIND = {
  /** The calendar marks exams, but none of this student's papers is listed. */
  exam: {
    title: "Exam day, no classes",
    text: "None of your exams is listed for this day.",
    icon: PenLine,
    tone: "red",
  },
  holiday: { title: "Holiday", text: "College is closed, no classes.", icon: Sun, tone: "amber" },
  free: { title: "Free day", text: "Nothing on your timetable.", icon: Coffee, tone: "emerald" },
} as const;

/**
 * Home, on a day with no classes. Says what kind of day it is and when classes
 * are back; the whole top row opens that day.
 */
export default function FreeDayCard({
  kind,
  reason,
  next,
  onOpenNext,
  onExams,
  onFreeRooms,
}: {
  kind: keyof typeof KIND;
  /** What the academic calendar calls the day, if it says. */
  reason?: string | null;
  next: { date: Date; count: number; tomorrow: boolean } | null;
  onOpenNext: () => void;
  onExams: () => void;
  onFreeRooms: () => void;
}) {
  const { title, text, icon: Icon, tone } = KIND[kind];
  // "Holiday: Holiday" says nothing, so only a real name replaces the default.
  const named = kind !== "exam" && reason && !/^(holiday|no classes scheduled)$/i.test(reason.trim());
  const when = next?.tomorrow
    ? "Tomorrow"
    : next?.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return (
    <section
      aria-label={title}
      className="overflow-hidden rounded-[14px] border-2 !border-border-ink bg-surface shadow-brutal-sm"
    >
      <div className="flex items-center gap-3 p-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 !border-border-ink tone-fill ${TONE_ICON_TILE[tone]}`}
        >
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h4 className="font-title text-lg font-extrabold leading-tight text-text-heading">{title}</h4>
          <p className="mt-0.5 text-sm leading-snug text-text-secondary text-pretty">{named ? reason : text}</p>
        </div>
      </div>
      {next ? (
        <button
          type="button"
          onClick={onOpenNext}
          className="flex min-h-12 w-full cursor-pointer items-center gap-2.5 border-t-2 border-border-ink bg-highlight px-3 py-2 text-left text-highlight-foreground"
        >
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 text-sm">
            Next classes: <span className="font-bold">{when}</span>, {next.count}{" "}
            {next.count === 1 ? "class" : "classes"}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
        </button>
      ) : null}
      <div className="grid grid-cols-2 divide-x-2 divide-border-ink border-t-2 border-border-ink">
        <button type="button" onClick={onFreeRooms} className={ACTION}>
          <DoorOpen className="h-4 w-4 shrink-0" aria-hidden />
          Free rooms
        </button>
        <button type="button" onClick={onExams} className={ACTION}>
          <PenLine className="h-4 w-4 shrink-0" aria-hidden />
          Exams
        </button>
      </div>
    </section>
  );
}
