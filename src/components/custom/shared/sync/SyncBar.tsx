"use client";

import { motion } from "framer-motion";
import { Check, ChevronUp, X, type LucideIcon } from "lucide-react";
import { FOCUS_RING_INSET } from "@/lib/uiTokens";
import { ProgressTrack } from "./ProgressTrack";

const SQUARE = `inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] transition-colors ${FOCUS_RING_INSET}`;

/** The small bar a sync runs in: above the bottom bar on phones, bottom right on a computer. */
export default function SyncBar({
  title,
  text,
  progress,
  icon: Icon,
  onOpen,
  onCancel,
  onWhatsNew,
}: {
  title: string;
  text: string;
  progress: number;
  icon: LucideIcon;
  onOpen: () => void;
  onCancel: () => void;
  onWhatsNew?: () => void;
}) {
  const done = progress >= 100;
  const percent = Math.min(100, Math.round(progress));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom,0px)+6rem)] z-50 mx-auto max-w-md overflow-hidden rounded-[14px] border-2 !border-border-ink bg-surface shadow-brutal-md sm:left-auto sm:right-6 sm:mx-0 sm:w-96 md:bottom-6"
    >
      <div className="flex items-center gap-1 pr-1.5">
        <button
          type="button"
          onClick={onOpen}
          title="Show sync details"
          className={`flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-3 pr-1 text-left ${FOCUS_RING_INSET}`}
        >
          <span
            aria-hidden
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-2 !border-border-ink ${
              done ? "bg-mint text-obsidian" : "bg-secondary text-secondary-foreground"
            }`}
          >
            {done ? <Check className="h-5 w-5" strokeWidth={3} /> : <Icon className="h-5 w-5" strokeWidth={2.2} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-base font-bold leading-snug text-text-heading">{title}</span>
              <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-text-primary">
                {done ? "Done" : `${percent}%`}
              </span>
            </span>
            <span role="status" className="mt-0.5 line-clamp-3 text-sm leading-snug text-text-muted">
              {text}
            </span>
          </span>
          {onWhatsNew ? null : <ChevronUp className="h-5 w-5 shrink-0 text-text-muted" aria-hidden />}
        </button>
        {onWhatsNew ? (
          <button
            type="button"
            onClick={onWhatsNew}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-[10px] border-2 !border-border-ink bg-highlight px-3 text-sm font-bold text-highlight-foreground shadow-brutal-sm brutal-press"
          >
            What&apos;s new
          </button>
        ) : null}
        <button
          type="button"
          onClick={onCancel}
          title={done ? "Close" : "Cancel sync"}
          aria-label={done ? "Close" : "Cancel sync"}
          className={`${SQUARE} text-text-muted hover:bg-surface-secondary hover:text-text-heading`}
        >
          <X className="h-5 w-5" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
      <ProgressTrack progress={progress} label={title} edge />
    </motion.div>
  );
}
