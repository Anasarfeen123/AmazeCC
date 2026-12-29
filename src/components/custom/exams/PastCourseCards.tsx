"use client";

import { GRADE_WASH } from "@/lib/gradeTone";
import { shortCourseName } from "@/lib/displayNames";
import { LayoutGrid, List } from "lucide-react";
import { cn } from "@amazecontinuityprojects/amazeui";

/** Grade letter colour on dark; on light the letter is ink over the grade wash. */
const GRADE_TEXT_DARK: Record<string, string> = {
  S: "dark:text-grade-s",
  A: "dark:text-grade-a",
  B: "dark:text-mint",
  C: "dark:text-grade-c",
  D: "dark:text-ochre",
  E: "dark:text-grade-e",
  F: "dark:text-coral",
  P: "dark:text-sage",
};

export type CourseView = "list" | "cards";

export function CourseViewSwitch({ value, onChange }: { value: CourseView; onChange: (v: CourseView) => void }) {
  const opt = (v: CourseView, label: string, Icon: typeof List) => (
    <button
      type="button"
      onClick={() => onChange(v)}
      aria-pressed={value === v}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] transition-colors",
        value === v ? "bg-secondary text-secondary-foreground" : "text-text-muted hover:text-text-primary",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
  return (
    <div
      className="flex items-center gap-0.5 rounded-[10px] border border-border-muted p-0.5"
      role="group"
      aria-label="Course view"
    >
      {opt("list", "Show as a list", List)}
      {opt("cards", "Show as cards", LayoutGrid)}
    </div>
  );
}

/** One finished course as a small card: the grade big, the total under it. */
export function CourseCard({
  title,
  grade,
  total,
  onOpen,
}: {
  title: string;
  grade?: string;
  total: string;
  onOpen: () => void;
}) {
  const g = (grade || "").trim().toUpperCase();
  return (
    <button
      type="button"
      onClick={onOpen}
      title={title}
      aria-label={`${title}, grade ${g || "not out"}, ${total}`}
      className={cn(
        "flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-[10px] border border-border-muted px-1.5 py-2.5 text-center transition-colors hover:border-border-ink",
        GRADE_WASH[g] ?? "bg-surface-secondary",
      )}
    >
      <span className="line-clamp-2 min-h-[2lh] text-xs font-medium leading-tight text-text-secondary">
        {shortCourseName(title, 24)}
      </span>
      <span
        data-private="marks"
        className={cn("font-display text-4xl font-bold leading-none text-text-primary", GRADE_TEXT_DARK[g])}
      >
        {g || "—"}
      </span>
      <span data-private="marks" className="font-mono text-sm font-bold tabular-nums text-text-secondary">
        {total}
      </span>
    </button>
  );
}
