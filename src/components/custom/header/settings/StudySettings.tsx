"use client";

import { GraduationCap, House, Target, Timer } from "lucide-react";
import { formatSemesterName } from "@/lib/formatSemesterName";
import { FIELD_INPUT } from "@/lib/uiTokens";
import config from "../../../../../config.json";
import { SegmentedControl, SelectField } from "../../shared/primitives";
import { ACTION_BUTTON, SettingBox, SettingLine, SettingSwitch } from "./SettingBox";
import type { SettingsPageProps } from "./types";

const CALENDARS = [
  { value: "ALL", label: "General semester" },
  { value: "ALL02", label: "General flexible" },
  { value: "ALL03", label: "General freshers" },
  { value: "ALL05", label: "General law" },
  { value: "ALL06", label: "Flexible freshers" },
  { value: "ALL08", label: "Cohort law" },
  { value: "ALL11", label: "Flexible research" },
  { value: "WEI", label: "Weekend intra semester" },
];

const TIMER = [
  { key: "taskPomodoroFocus", label: "Focus", unit: "min", min: 5, max: 120, start: 25 },
  { key: "taskPomodoroBreak", label: "Break", unit: "min", min: 1, max: 60, start: 5 },
  { key: "taskPomodoroRounds", label: "Rounds", unit: "", min: 1, max: 16, start: 4 },
] as const;

export default function StudySettings({
  settings,
  update,
  currentSemester,
  semester,
  setSemester,
  onSaveSemester,
  calendarType,
  setCalendarType,
  residentialStatus,
  setResidentialStatus,
  withBus,
  setWithBus,
}: SettingsPageProps & {
  currentSemester: string;
  semester: string;
  setSemester: (id: string) => void;
  onSaveSemester: () => void;
  calendarType?: string;
  setCalendarType: (type: string) => void;
  residentialStatus?: string;
  setResidentialStatus: (status: "hosteller" | "dayscholar") => void;
  withBus: boolean;
  setWithBus: (on: boolean) => void;
}) {
  const goal = settings.targetAttendance ?? 75;
  const changed = !!semester && semester !== currentSemester;

  return (
    <div className="space-y-5">
      <SettingBox name="Semester" icon={GraduationCap} tone="sky">
        <SettingLine wide title="Semester" hint="Changing it loads that semester from VTOP.">
          <div className="space-y-2">
            <SelectField
              aria-label="Semester"
              value={semester}
              onChange={setSemester}
              options={(config.semesterIDs ?? []).map((id: string) => ({ value: id, label: formatSemesterName(id) }))}
              searchable
              className="sm:!w-full"
            />
            {changed ? (
              <button
                type="button"
                onClick={onSaveSemester}
                className={`${ACTION_BUTTON} w-full bg-primary text-primary-foreground`}
              >
                Switch to {formatSemesterName(semester)}
              </button>
            ) : null}
          </div>
        </SettingLine>
        <SettingLine wide title="Academic calendar" hint="Which VIT calendar you follow. Most students use General.">
          <SelectField
            aria-label="Academic calendar"
            value={calendarType || "ALL"}
            onChange={setCalendarType}
            options={CALENDARS}
            searchable={false}
            className="sm:!w-full"
          />
        </SettingLine>
      </SettingBox>

      <SettingBox name="Attendance goal" icon={Target} tone="emerald">
        <div className="space-y-3 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="attendance-goal" className="text-base font-bold text-text-heading">
              Keep every course above
            </label>
            <output htmlFor="attendance-goal" className="font-display text-3xl font-bold text-text-heading">
              {goal}%
            </output>
          </div>
          <input
            id="attendance-goal"
            type="range"
            min={60}
            max={100}
            step={1}
            value={goal}
            aria-valuetext={`${goal} percent`}
            onChange={(e) => update({ targetAttendance: Number(e.target.value) })}
            className="h-11 w-full cursor-pointer accent-primary"
          />
          <p className="text-sm text-text-muted">
            {goal < 75
              ? "This is under VIT's 75% rule. You could be stopped from writing the exam."
              : goal === 75
                ? "VIT needs 75% to let you write the exam."
                : `${goal - 75}% above the 75% VIT needs. Skip plans and warnings use this number.`}
          </p>
        </div>
      </SettingBox>

      <SettingBox name="Hostel and travel" icon={House} tone="amber">
        <SettingLine wide title="Where you live" hint="Decides if you see hostel pages or bus pages.">
          <SegmentedControl
            grow
            value={residentialStatus === "dayscholar" ? "dayscholar" : "hosteller"}
            onChange={(v) => {
              setResidentialStatus(v as "hosteller" | "dayscholar");
              if (v === "hosteller") setWithBus(false);
            }}
            options={[
              { value: "hosteller", label: "Hostel" },
              { value: "dayscholar", label: "Day scholar" },
            ]}
          />
        </SettingLine>
        {residentialStatus === "dayscholar" ? (
          <SettingSwitch
            title="I use the VIT bus"
            hint="You are registered for university transport."
            checked={withBus}
            onChange={setWithBus}
          />
        ) : (
          <SettingSwitch
            title="Show only my mess menu"
            hint="Picks the menu for this week of the month."
            checked={settings.smartMessFilter ?? false}
            onChange={(on) => update({ smartMessFilter: on })}
          />
        )}
      </SettingBox>

      <SettingBox name="Focus timer" icon={Timer} tone="violet" note="What the timer in Tasks starts with.">
        <div className="grid grid-cols-3 gap-3 p-4">
          {TIMER.map((t) => (
            <label key={t.key} className="block min-w-0 text-sm font-bold text-text-heading">
              {t.label}
              {t.unit ? <span className="font-normal text-text-muted"> ({t.unit})</span> : null}
              <input
                type="number"
                inputMode="numeric"
                min={t.min}
                max={t.max}
                // Saved on leaving the field, so "25" can be cleared and retyped.
                key={settings[t.key] ?? t.start}
                defaultValue={settings[t.key] ?? t.start}
                onBlur={(e) => {
                  const n = Math.round(Number(e.target.value)) || t.start;
                  const next = Math.min(t.max, Math.max(t.min, n));
                  e.target.value = String(next);
                  if (next !== settings[t.key]) update({ [t.key]: next });
                }}
                className={`${FIELD_INPUT} mt-1.5 !px-3`}
              />
            </label>
          ))}
        </div>
      </SettingBox>
    </div>
  );
}
