"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TONE_ICON_TILE } from "@/lib/uiTokens";

export const SYNC_BUTTON =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 !border-border-ink px-4 text-center text-base font-bold shadow-brutal-sm brutal-press disabled:cursor-not-allowed disabled:opacity-60";
export const SYNC_PRIMARY = `${SYNC_BUTTON} bg-primary text-primary-foreground`;
export const SYNC_PLAIN = `${SYNC_BUTTON} bg-surface text-text-primary`;

/** The window when there is one thing to say: offline, done, failed. */
export default function SyncMessage({
  icon: Icon,
  tone,
  title,
  children,
  actions,
  footer,
  busy = false,
}: {
  icon: LucideIcon;
  /** Key of `TONE_ICON_TILE`. */
  tone: string;
  title: string;
  children: ReactNode;
  /** Most useful first. */
  actions?: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5 pb-1">
      <div className="flex flex-col items-center gap-4 text-center" role="status">
        <span
          aria-hidden
          className={`flex h-16 w-16 items-center justify-center rounded-[14px] border-2 !border-border-ink tone-fill ${TONE_ICON_TILE[tone]}`}
        >
          <Icon className={`h-8 w-8 ${busy ? "animate-spin motion-reduce:animate-none" : ""}`} strokeWidth={2.4} />
        </span>
        <div>
          <h2 className="font-title text-2xl font-extrabold leading-tight text-text-heading">{title}</h2>
          <div className="mx-auto mt-2 max-w-sm text-base leading-relaxed text-text-primary">{children}</div>
        </div>
      </div>
      {actions ? <div className="flex flex-col gap-3">{actions}</div> : null}
      {footer}
    </div>
  );
}
