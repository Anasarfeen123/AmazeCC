"use client";

import type { ReactNode } from "react";
import { AlertCircle, Check, Loader2, Minimize2, Server, X, type LucideIcon } from "lucide-react";
import SelectField, { type SelectOption } from "../primitives/SelectField";
import { ProgressTrack } from "./ProgressTrack";
import { SYNC_PLAIN, SYNC_PRIMARY } from "./SyncMessage";
import type { SyncStep } from "./lines";

const STATUS_WORD = { done: "Done", active: "Now", waiting: "Waiting", error: "Failed" } as const;

function StepIcon({ status }: { status: SyncStep["status"] }) {
  const base = "flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border-2";
  if (status === "done")
    return (
      <span aria-hidden className={`${base} !border-border-ink bg-mint text-obsidian`}>
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
    );
  if (status === "error")
    return (
      <span aria-hidden className={`${base} !border-border-ink bg-coral text-obsidian`}>
        <AlertCircle className="h-4 w-4" strokeWidth={2.6} />
      </span>
    );
  if (status === "active")
    return (
      <span aria-hidden className={`${base} !border-border-ink bg-highlight text-highlight-foreground`}>
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2.6} />
      </span>
    );
  return <span aria-hidden className={`${base} border-dashed border-border-muted`} />;
}

/** A sync in progress: how far, which part, and the few choices worth having mid-run. */
export default function SyncRunning({
  title,
  icon: Icon,
  headline,
  progress,
  steps,
  mode,
  server,
  slow,
  log,
  onUseBackup,
  onBackground,
  onCancel,
}: {
  title: string;
  icon: LucideIcon;
  headline: string;
  progress: number;
  steps: SyncStep[];
  mode?: { value: string; options: SelectOption<string>[]; onChange: (id: string) => void };
  server: { value: string; options: SelectOption<string>[]; onChange: (url: string) => void };
  slow: boolean;
  log: ReactNode;
  onUseBackup: () => void;
  onBackground: () => void;
  onCancel: () => void;
}) {
  const percent = Math.min(100, Math.round(progress));
  return (
    <div className="flex flex-col gap-4 pb-1">
      <section className="overflow-hidden rounded-[14px] border-2 !border-border-ink bg-primary text-primary-foreground">
        <div className="flex items-center gap-3 px-4 pt-4">
          <span
            aria-hidden
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border-2 !border-border-ink bg-secondary text-secondary-foreground"
          >
            <Icon className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <h2 className="min-w-0 flex-1 font-title text-xl font-extrabold leading-tight">{title}</h2>
          <span className="shrink-0 font-display text-4xl font-bold leading-none tabular-nums">{percent}%</span>
        </div>
        <div className="space-y-3 p-4">
          <ProgressTrack progress={progress} label={title} />
          <p role="status" className="min-h-6 text-base font-semibold leading-snug">
            {headline}
          </p>
        </div>
      </section>

      <ol className="divide-y divide-border-muted overflow-hidden rounded-[14px] border-2 !border-border-ink bg-surface">
        {steps.map((step) => (
          <li
            key={step.label}
            aria-current={step.status === "active" ? "step" : undefined}
            className="flex min-h-13 items-center gap-3 px-4 py-2.5"
          >
            <StepIcon status={step.status} />
            <span
              className={`min-w-0 flex-1 text-base leading-snug ${
                step.status === "waiting" ? "text-text-muted" : "font-bold text-text-heading"
              }`}
            >
              {step.label}
            </span>
            <span className="shrink-0 text-sm font-semibold text-text-muted">{STATUS_WORD[step.status]}</span>
          </li>
        ))}
      </ol>

      {slow ? (
        <div className="space-y-3 rounded-[14px] border-2 !border-border-ink bg-warning-surface p-4">
          <p className="text-base leading-snug text-text-primary">
            <strong className="text-text-heading">Taking long?</strong> Our backup server may be faster.
          </p>
          <button type="button" onClick={onUseBackup} className={SYNC_PLAIN}>
            <Server className="h-5 w-5" aria-hidden />
            Use the backup server
          </button>
        </div>
      ) : null}

      <div className={`grid gap-3 ${mode ? "grid-cols-2" : ""}`}>
        {mode ? (
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-bold text-text-heading">Sync mode</p>
            <SelectField
              aria-label="Sync mode"
              className="!w-full"
              value={mode.value}
              options={mode.options}
              onChange={mode.onChange}
            />
          </div>
        ) : null}
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-bold text-text-heading">Server</p>
          <SelectField
            aria-label="Server"
            className="!w-full"
            value={server.value}
            options={server.options}
            onChange={server.onChange}
          />
        </div>
      </div>

      {log}

      {/* Always in reach, however long the rest gets. */}
      <div className="sticky -bottom-5 -mx-4 -mb-6 grid grid-cols-2 gap-3 border-t-2 !border-border-ink bg-surface px-4 pb-5 pt-3 sm:-bottom-6 sm:-mx-5 sm:-mb-7 sm:px-5 sm:pb-6">
        <button
          type="button"
          onClick={onBackground}
          title="Run in background"
          className={`${SYNC_PRIMARY} order-2 !px-2 max-sm:!text-sm`}
        >
          <Minimize2 className="h-5 w-5 shrink-0 max-[359px]:hidden" aria-hidden />
          Keep using the app
        </button>
        <button type="button" onClick={onCancel} className={`${SYNC_PLAIN} !px-2 max-sm:!text-sm`}>
          <X className="h-5 w-5" aria-hidden />
          Cancel sync
        </button>
      </div>
    </div>
  );
}
