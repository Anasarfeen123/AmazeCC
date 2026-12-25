"use client";

import { useCallback, useMemo, useState } from "react";
import { Zap, CalendarRange, CalendarDays, CalendarClock, RotateCcw, type LucideIcon } from "lucide-react";
import {
  BUILT_IN_MODES,
  loadCadenceOverrides,
  setCadenceOverride,
  resetCadenceOverrides,
} from "@/lib/sync-engine/sync-modes";
import { getOpLabel } from "@/lib/sync-engine/sync-session";
import { getSyncTimes, formatSyncAge } from "@/lib/syncTimes";

const TIER_ICONS: Record<string, LucideIcon> = {
  daily: Zap,
  weekly: CalendarRange,
  monthly: CalendarDays,
  quarterly: CalendarClock,
};

const CADENCE_CHIP: Record<string, string> = {
  daily: "bg-success-surface text-success-foreground border-border-ink",
  weekly: "bg-secondary text-secondary-foreground border-border-ink",
  monthly: "bg-secondary text-secondary-foreground border-border-ink",
  quarterly: "bg-warning-surface text-warning-foreground border-border-ink",
};

/**
 * The cadence guide: what each built-in sync tier pulls, when it is due, and
 * one switch per op to leave it out — e.g. drop Social or Events and the
 * tiered presets will skip them forever. Read top-to-bottom the tiers are
 * cumulative: quarterly runs everything above it.
 *
 * The staleness gate in the engine skips any op whose last success is inside
 * its cadence window, so an everyday app sweep costs almost nothing while
 * silently picking up whatever has come due.
 */
export default function SyncCadenceGuide() {
  const [overrides, setOverrides] = useState(() => loadCadenceOverrides());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [, forceRender] = useState(0);
  const times = getSyncTimes();

  const tiers = useMemo(() => BUILT_IN_MODES, []);

  const toggle = useCallback((tierId: string, op: string) => {
    setOverrides((prev) => {
      const next = { ...prev, [op]: prev[op] === false };
      setCadenceOverride(op, next[op]);
      return next;
    });
    forceRender((n) => n + 1);
  }, []);

  const lastSynced = (op: string) => {
    const at = times[op];
    return typeof at === "number" ? formatSyncAge(at, Date.now()) : "never";
  };

  const anyDisabled = Object.values(overrides).some((v) => v === false);

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-text-primary">
        When AmazeCC syncs by itself, it fetches each group this often. Open a group to leave something out. Tapping
        Sync yourself always fetches the whole mode.
      </p>
      {anyDisabled ? (
        <button
          type="button"
          onClick={() => {
            resetCadenceOverrides();
            setOverrides({});
          }}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-text-primary underline underline-offset-2"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Turn everything back on
        </button>
      ) : null}

      <div className="space-y-2">
        {tiers.map((tier) => {
          const Icon = TIER_ICONS[tier.id] ?? CalendarDays;
          const open = expanded === tier.id;
          const disabledCount = tier.steps.filter((s) => overrides[s.op] === false).length;
          const due = lastSynced(tier.steps[0]?.op ?? "nope");
          return (
            <div key={tier.id} className="rounded-2xl border-2 border-border-ink bg-surface-secondary overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(open ? null : tier.id)}
                aria-expanded={open}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left cursor-pointer hover:bg-surface-hover transition-colors"
              >
                <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-secondary text-secondary-foreground border border-border-ink">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-bold text-text-heading">{tier.label}</span>
                    <span
                      className={`text-xs font-bold uppercase px-1.5 py-0.5 rounded-md border shrink-0 ${CADENCE_CHIP[tier.id]}`}
                    >
                      {tier.id === "daily"
                        ? "Daily"
                        : tier.id === "weekly"
                          ? "Weekly"
                          : tier.id === "monthly"
                            ? "Monthly"
                            : "3 months"}
                    </span>
                    {disabledCount > 0 && (
                      <span className="text-xs font-bold text-warning-foreground">{disabledCount} off</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm leading-snug text-text-muted">{tier.description}</p>
                </div>
                <span className="text-xs font-medium text-text-muted shrink-0 tabular-nums">
                  {due === "never" ? "" : `synced ${due}`}
                </span>
              </button>

              {open && (
                <div className="border-t border-border-ink px-3 py-2 space-y-1">
                  {tier.steps.map((step) => {
                    const enabled = overrides[step.op] !== false;
                    return (
                      <div
                        key={step.op}
                        role="group"
                        className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-surface-hover transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-text-primary">{getOpLabel(step.op)}</p>
                          <p className="text-xs text-text-muted">
                            {step.every ? (step.every === 1 ? "Every day" : `Every ${step.every} days`) : "Every time"}{" "}
                            · synced {lastSynced(step.op)}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`${enabled ? "Disable" : "Enable"} ${getOpLabel(step.op)} in automatic syncs`}
                          onClick={(e) => {
                            e.preventDefault();
                            toggle(tier.id, step.op);
                          }}
                          className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
                            enabled ? "bg-primary" : "bg-surface-tertiary "
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-surface shadow transition-all ${
                              enabled ? "left-[18px]" : "left-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                  <p className="text-xs text-text-muted pt-1">
                    Turning something off here leaves it out of every group. Your own sync modes don&apos;t change.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
