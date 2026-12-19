"use client";

import { useEffect, useState, type ElementType } from "react";
import { Check, LayoutGrid, Pencil, Plus, Search } from "lucide-react";
import BottomSheet from "../shared/BottomSheet";

export interface HomeShortcut {
  key: string;
  label: string;
  Icon: ElementType;
  onClick: () => void;
}

const STORE = "amazecc_home_shortcuts";

export const DEFAULT_SHORTCUTS = ["timetable", "exams", "predictor", "grades", "rooms", "od", "classmates"];
const MAX = 8;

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
export default function HomeShortcuts({ all }: { all: HomeShortcut[] }) {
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
        <ul className="grid grid-cols-4 xl:grid-cols-[1.3fr_1fr_.85fr_.85fr] overflow-hidden rounded-[10px] border-2 border-border-muted bg-surface">
          {pinned.slice(0, 3).map(({ key, label, Icon, onClick }) => (
            <li key={key} className="min-w-0 border-r border-border-muted">
              <button
                type="button"
                onClick={onClick}
                aria-label={label}
                className="flex min-h-11 w-full items-center justify-center gap-0.5 rounded-[10px] px-0 text-text-secondary hover:bg-surface-secondary motion-reduce:transition-none"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span aria-hidden className="truncate text-xs font-semibold leading-tight">
                  {key === "predictor" ? "Skip" : label}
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
              className="flex min-h-11 w-full items-center justify-center gap-0.5 rounded-[10px] px-0 text-text-secondary hover:bg-surface-secondary motion-reduce:transition-none"
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="text-xs font-semibold leading-tight">More</span>
            </button>
          </li>
        </ul>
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
                {editing ? `Choose up to ${MAX} · ${chosen.length} selected` : "Your first three pins appear on Home."}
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
                            <Icon className="h-5 w-5 shrink-0 text-text-muted" aria-hidden />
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
