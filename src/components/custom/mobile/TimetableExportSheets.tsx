"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Download, ImageIcon, Share2 } from "lucide-react";
import BottomSheet from "../shared/BottomSheet";
import CalendarExportNote from "../shared/CalendarExportNote";
import { SegmentedControl, ToggleRow } from "../shared/primitives";
import { PRIMARY_BUTTON } from "@/lib/uiTokens";
import { buildSemesterIcs, isAndroid, saveIcs, type ExamPaper, type SemesterDay, type TimetableClass } from "@/lib/ics";
import { downloadTimetablePng, drawTimetablePng, shareTimetablePng, type ImageClass } from "@/lib/timetableImage";

const SECONDARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border-2 border-border-ink bg-surface px-4 font-mono text-sm font-bold uppercase tracking-[0.06em] text-text-primary shadow-brutal-sm brutal-press cursor-pointer disabled:opacity-60";

const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/**
 * "Add to calendar", with choices (user: "add proper features"). Real dated
 * events for the rest of the semester: holidays, exam days and day-order
 * swaps are already applied, so the phone's calendar matches the college's.
 */
export function CalendarExportSheet({
  timetable,
  days,
  exams,
  until,
  onClose,
}: {
  timetable: Record<string, TimetableClass[]>;
  days: SemesterDay[];
  exams: Record<string, ExamPaper[]> | null;
  until: Date | null;
  onClose: () => void;
}) {
  const [classes, setClasses] = useState(true);
  const [withExams, setWithExams] = useState(Boolean(exams));
  const [holidays, setHolidays] = useState(days.length > 0);
  const [reminder, setReminder] = useState<"0" | "5" | "10" | "15">("10");
  const [note, setNote] = useState(false);

  const result = useMemo(
    () =>
      buildSemesterIcs({
        timetable,
        days,
        exams,
        include: { classes, exams: withExams, holidays },
        reminderMinutes: Number(reminder),
        until,
      }),
    [timetable, days, exams, classes, withExams, holidays, reminder, until],
  );
  const total = result.counts.classes + result.counts.exams + result.counts.holidays;

  return (
    <BottomSheet
      onClose={onClose}
      overlayId="home-calendar-export"
      maxWidth="max-w-md"
      title="Add to calendar"
      subtitle="Google Calendar, Apple Calendar or Outlook"
      icon={<CalendarPlus className="h-5 w-5" />}
      accent="bg-secondary border-border-ink text-secondary-foreground"
    >
      <div className="space-y-4 pb-2">
        <div className="divide-y-2 divide-border-muted rounded-[12px] border-2 border-border-ink bg-surface">
          <ToggleRow
            className="px-3"
            title="Classes"
            description={`${result.counts.classes || "No"} classes, ${fmt(result.from)} to ${fmt(result.until)}`}
            checked={classes}
            onCheckedChange={setClasses}
          />
          <ToggleRow
            className="px-3"
            title="Exams"
            description={
              exams
                ? `${result.counts.exams} upcoming, with reminders the evening before and an hour before`
                : "No exam schedule synced yet"
            }
            checked={withExams && Boolean(exams)}
            onCheckedChange={setWithExams}
            disabled={!exams}
          />
          <ToggleRow
            className="px-3"
            title="Holidays"
            description={
              days.length
                ? `${result.counts.holidays} all-day events from the academic calendar`
                : "No academic calendar synced yet"
            }
            checked={holidays && days.length > 0}
            onCheckedChange={setHolidays}
            disabled={days.length === 0}
          />
        </div>

        {classes ? (
          <div className="space-y-2">
            <p className="px-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-muted">
              Remind me before class
            </p>
            <SegmentedControl
              grow
              options={[
                { value: "0" as const, label: "Off" },
                { value: "5" as const, label: "5 min" },
                { value: "10" as const, label: "10 min" },
                { value: "15" as const, label: "15 min" },
              ]}
              value={reminder}
              onChange={setReminder}
            />
          </div>
        ) : null}

        <p className="px-1 text-xs leading-relaxed text-text-muted">
          {days.length
            ? "Holidays, exam days and day-order swaps from the academic calendar are already applied. "
            : "No academic calendar yet, so classes follow your usual week. "}
          Adding again later updates the same events instead of making copies.
        </p>

        {note ? <CalendarExportNote file="AmazeCC-semester.ics" onClose={() => setNote(false)} /> : null}

        <button
          type="button"
          disabled={total === 0}
          onClick={async () => {
            const r = await saveIcs("AmazeCC-semester.ics", result.ics);
            setNote(r === "downloaded" && isAndroid());
          }}
          className={`w-full justify-center cursor-pointer disabled:opacity-50 ${PRIMARY_BUTTON}`}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden />
          {total ? `Add ${total} events` : "Nothing to add"}
        </button>
      </div>
    </BottomSheet>
  );
}

/**
 * "Share as image", with a live preview (user: "add proper features"). A
 * portrait layout made for a phone screen and WhatsApp, or the wide grid;
 * light or dark; rooms on or off; the whole week or just one day.
 */
export function ShareImageSheet({
  timetable,
  subtitle,
  dayCode,
  onClose,
}: {
  timetable: Record<string, ImageClass[]>;
  subtitle?: string;
  /** The day selected on Home, for the "one day" option. */
  dayCode: string;
  onClose: () => void;
}) {
  const [layout, setLayout] = useState<"phone" | "wide">("phone");
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  const [range, setRange] = useState<"week" | "day">("week");
  const [rooms, setRooms] = useState(true);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    setBusy(true);
    drawTimetablePng(timetable, {
      title: range === "day" ? `My ${dayName(dayCode)}` : "My timetable",
      subtitle,
      layout,
      theme,
      rooms,
      days: range === "day" ? [dayCode] : undefined,
    })
      .then((b) => {
        if (cancelled) return;
        made = URL.createObjectURL(b);
        setBlob(b);
        setUrl(made);
      })
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [timetable, subtitle, layout, theme, rooms, range, dayCode]);

  return (
    <BottomSheet
      onClose={onClose}
      overlayId="home-share-image"
      maxWidth="max-w-md"
      title="Share as image"
      subtitle="A clean picture of your timetable"
      icon={<ImageIcon className="h-5 w-5" />}
      accent="bg-secondary border-border-ink text-secondary-foreground"
    >
      <div className="space-y-4 pb-2">
        <div className="flex max-h-[38vh] justify-center overflow-auto rounded-[12px] border-2 border-border-ink bg-surface-secondary p-2">
          {url ? (
            <img
              src={url}
              alt="Preview of the timetable picture"
              className={`h-auto rounded-[6px] ${layout === "phone" ? "w-2/3" : "w-full"} ${busy ? "opacity-60" : ""}`}
            />
          ) : (
            <p className="py-10 font-mono text-xs uppercase tracking-[0.06em] text-text-muted">Drawing…</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <SegmentedControl
            grow
            options={[
              { value: "phone" as const, label: "Phone" },
              { value: "wide" as const, label: "Wide" },
            ]}
            value={layout}
            onChange={setLayout}
          />
          <SegmentedControl
            grow
            options={[
              { value: "light" as const, label: "Light" },
              { value: "dark" as const, label: "Dark" },
            ]}
            value={theme}
            onChange={setTheme}
          />
          <SegmentedControl
            grow
            options={[
              { value: "week" as const, label: "Week" },
              { value: "day" as const, label: dayName(dayCode).slice(0, 3) },
            ]}
            value={range}
            onChange={setRange}
          />
          <SegmentedControl
            grow
            options={[
              { value: "on" as const, label: "Rooms" },
              { value: "off" as const, label: "No rooms" },
            ]}
            value={rooms ? "on" : "off"}
            onChange={(v) => setRooms(v === "on")}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!blob}
            onClick={() => blob && downloadTimetablePng(blob)}
            className={SECONDARY_BUTTON}
          >
            <Download className="h-4 w-4" aria-hidden />
            Save
          </button>
          <button
            type="button"
            disabled={!blob}
            onClick={() => blob && void shareTimetablePng(blob)}
            className={`justify-center cursor-pointer disabled:opacity-50 ${PRIMARY_BUTTON}`}
          >
            <Share2 className="h-4 w-4" aria-hidden />
            Share
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

function dayName(code: string): string {
  return (
    { MON: "Monday", TUE: "Tuesday", WED: "Wednesday", THU: "Thursday", FRI: "Friday", SAT: "Saturday", SUN: "Sunday" }[
      code
    ] ?? "day"
  );
}
