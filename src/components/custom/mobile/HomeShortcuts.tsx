"use client";

import { useEffect, useState, type ElementType } from "react";
import { Check, LayoutGrid, Pencil, Plus, Search } from "lucide-react";
import BottomSheet from "../shared/BottomSheet";
import { moduleTone } from "@/lib/uiTokens";

export interface HomeShortcut {
  key: string;
  label: string;
  Icon: ElementType;
  onClick: () => void;
}

const STORE = "amazecc_home_shortcuts";

export const DEFAULT_SHORTCUTS = ["timetable", "exams", "predictor", "grades", "rooms", "od", "classmates"];
const MAX = 8;

/** Shortcut key -> module id, so each tile wears its module's colour. */
const SHORTCUT_MODULE: Record<string, string> = {
  timetable: "timetable",
  exams: "academics-schedule",
  predictor: "attendance-predictor",
  grades: "academics-grades",
  marks: "tools-marks-predictor",
  rooms: "free-class",
  od: "tool-od-hours",
  classmates: "friend-finder",
  faculty: "faculty-schedule",
  calendar: "attendance-calendar",
  biometric: "attendance",
  mess: "hostel-mess",
  tasks: "tasks",
};
const tone = (key: string) => moduleTone(SHORTCUT_MODULE[key] ?? "tools");

/** Short names for the small tiles; the full name stays the accessible name. */
const SHORT_LABEL: Record<string, string> = {
  predictor: "Skip planner",
  grades: "Grades",
  biometric: "Biometric",
  rooms: "Free rooms",
};

const TILE_ICON = "flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border-2 border-border-ink";

function readChosen(all: HomeShortcut[]): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "null");
    if (Array.isArray(raw)) {
      const keys = raw.filter((k): k is string => typeof k === "string" && all.some((s) => s.key === k));
      return keys;
    }
  } catch {}
  return DEFAULT_SHORTCUTS.filter((k) => all.some((s) => s.key === k));
}

/** Pinned shortcuts share the existing saved order across layouts. */
/**
 * `bar`: phones, a row of three pins and More.
 * `panel`: wide screens, up to six pins in two columns and "All shortcuts".
 */
export default function HomeShortcuts({ all, layout = "bar" }: { all: HomeShortcut[]; layout?: "bar" | "panel" }) {
  const [chosen, setChosen] = useState<string[]>(DEFAULT_SHORTCUTS);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const sync = () => setChosen(readChosen(all));
    sync();
    window.addEventListener("amazecc-shortcuts-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("amazecc-shortcuts-changed", sync);
      window.removeEventListener("storage", sync);
    };
    // `all` is rebuilt every render; the keys are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all.map((s) => s.key).join(",")]);

  const toggle = (key: string) => {
    const next = chosen.includes(key)
      ? chosen.filter((k) => k !== key)
      : chosen.length >= MAX
        ? chosen
        : [...chosen, key];
    setChosen(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
      window.dispatchEvent(new Event("amazecc-shortcuts-changed"));
    } catch {}
  };

  const editButton = (
    <button
      type="button"
      onClick={() => setEditing((e) => !e)}
      aria-pressed={editing}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-border-ink px-3 text-sm font-semibold brutal-press ${
        editing ? "bg-highlight text-highlight-foreground shadow-brutal-sm" : "bg-surface text-text-muted"
      }`}
    >
      {editing ? <Check className="h-4 w-4" aria-hidden /> : <Pencil className="h-3.5 w-3.5" aria-hidden />}
      {editing ? "Done" : "Edit"}
    </button>
  );

  const pinned = chosen
    .map((key) => all.find((item) => item.key === key))
    .filter((item): item is HomeShortcut => Boolean(item));
  const categories: Array<{ label: string; keys: string[] }> = [
    { label: "Academics", keys: ["timetable", "exams", "grades", "marks", "faculty"] },
    { label: "Attendance", keys: ["predictor", "od", "calendar", "biometric"] },
    { label: "Campus and tools", keys: ["rooms", "mess", "tasks", "classmates"] },
  ];
  const search = query.trim().toLowerCase();
  const matches = all.filter((item) => item.label.toLowerCase().includes(search));
  const categorized = new Set(categories.flatMap((category) => category.keys));
  const groups = [
    ...categories,
    { label: "More", keys: all.filter((item) => !categorized.has(item.key)).map((item) => item.key) },
  ];

  return (
    <>
      <nav aria-label="Shortcuts">
        {layout === "panel" ? (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-muted">Shortcuts</h3>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setEditing(true);
                  setOpen(true);
                }}
                className="min-h-8 cursor-pointer rounded-[6px] px-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-muted hover:text-text-primary"
              >
                Edit pins
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {pinned.slice(0, 6).map(({ key, label, Icon, onClick }) => (
                <li key={key} className="min-w-0">
                  <button
                    type="button"
                    onClick={onClick}
                    className="flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-[10px] border-2 border-border-ink bg-surface px-2 py-1.5 text-left brutal-press"
                  >
                    <span className={`${TILE_ICON} !h-8 !w-8 ${tone(key)}`}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 line-clamp-2 text-sm font-semibold leading-tight text-text-primary">
                      {label}
                    </span>
                  </button>
                </li>
              ))}
              <li className="col-span-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setEditing(false);
                    setOpen(true);
                  }}
                  aria-haspopup="dialog"
                  aria-expanded={open}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-border-muted font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-secondary hover:border-border-ink hover:text-text-primary"
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden />
                  All shortcuts
                </button>
              </li>
            </ul>
          </>
        ) : (
          <ul className="grid grid-cols-4 gap-2">
            {pinned.slice(0, 3).map(({ key, label, Icon, onClick }) => (
              <li key={key} className="min-w-0">
                <button
                  type="button"
                  onClick={onClick}
                  aria-label={label}
                  className="flex min-h-[80px] w-full cursor-pointer flex-col items-center justify-start gap-1.5 rounded-[12px] border-2 border-border-ink bg-surface px-1 pt-2 pb-1.5 shadow-brutal-sm brutal-press"
                >
                  <span className={`${TILE_ICON} ${tone(key)}`}>
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span
                    aria-hidden
                    className="line-clamp-2 w-full break-words text-center text-xs font-semibold leading-tight text-text-primary"
                  >
                    {SHORT_LABEL[key] ?? label}
                  </span>
                </button>
              </li>
            ))}
            <li className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setEditing(false);
                  setOpen(true);
                }}
                aria-haspopup="dialog"
                aria-expanded={open}
                className="flex min-h-[80px] w-full cursor-pointer flex-col items-center justify-start gap-1.5 rounded-[12px] border-2 border-dashed border-border-muted px-1 pt-2 pb-1.5 text-text-secondary hover:border-border-ink"
              >
                <span className={`${TILE_ICON} border-border-muted bg-surface-secondary`}>
                  <LayoutGrid className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <span className="text-xs font-semibold leading-tight">More</span>
              </button>
            </li>
          </ul>
        )}
      </nav>
      {open ? (
        <BottomSheet
          onClose={() => setOpen(false)}
          overlayId="home-shortcuts"
          maxWidth="max-w-md"
          title="Shortcuts"
          subtitle="Find a shortcut or choose your pins."
          avoidKeyboard
        >
          <div className="space-y-4 pb-2">
            <label className="flex min-h-11 items-center gap-2 rounded-[10px] border-2 border-border-ink bg-surface px-3 text-text-muted">
              <Search className="h-4 w-4 shrink-0" aria-hidden />
              <span className="sr-only">Search shortcuts</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search shortcuts"
                className="min-w-0 w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
              />
            </label>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-text-muted">
                {editing
                  ? `Choose up to ${MAX} · ${chosen.length} selected`
                  : "Pins show on Home: three on phones, six on wide screens."}
              </p>
              {editButton}
            </div>
            {groups.map((group) => {
              const items = group.keys
                .map((key) => matches.find((item) => item.key === key))
                .filter((item): item is HomeShortcut => Boolean(item));
              if (!items.length) return null;
              return (
                <section key={group.label} aria-label={group.label}>
                  <h3 className="mb-1 font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-muted">
                    {group.label}
                  </h3>
                  <ul>
                    {items.map(({ key, label, Icon, onClick }) => {
                      const on = chosen.includes(key);
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => {
                              if (editing) toggle(key);
                              else {
                                setOpen(false);
                                onClick();
                              }
                            }}
                            aria-pressed={editing ? on : undefined}
                            disabled={editing && !on && chosen.length >= MAX}
                            className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-2 text-left text-sm font-semibold text-text-primary hover:bg-surface-secondary disabled:opacity-50"
                          >
                            <span className={`${TILE_ICON} !h-8 !w-8 ${tone(key)}`}>
                              <Icon className="h-4 w-4" aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">{label}</span>
                            {editing ? (
                              on ? (
                                <Check className="h-4 w-4" aria-hidden />
                              ) : (
                                <Plus className="h-4 w-4" aria-hidden />
                              )
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
            {!matches.length ? <p className="py-3 text-sm text-text-muted">No shortcuts found.</p> : null}
          </div>
        </BottomSheet>
      ) : null}
    </>
  );
}
