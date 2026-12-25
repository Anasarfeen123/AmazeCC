"use client";

import { useState } from "react";
import { AlertCircle, Check, CheckCircle2, ChevronDown, Circle, Copy, Info } from "lucide-react";
import { FOCUS_RING_INSET } from "@/lib/uiTokens";
import { parseLogLine, type LineStatus } from "./lines";

function LineIcon({ status }: { status: LineStatus }) {
  const size = "mt-0.5 h-4 w-4 shrink-0";
  if (status === "success") return <CheckCircle2 className={`${size} text-success-foreground`} aria-label="Done:" />;
  if (status === "error") return <AlertCircle className={`${size} text-danger-foreground`} aria-label="Problem:" />;
  if (status === "info") return <Info className={`${size} text-text-muted`} aria-hidden />;
  return <Circle className={`${size} text-text-muted`} aria-hidden />;
}

/** What the run did, line by line. Closed until asked for. */
export default function SyncLog({ lines, copyText }: { lines: string[]; copyText: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  if (lines.length === 0) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <div className="overflow-hidden rounded-[10px] border-2 !border-border-ink bg-surface">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left text-base font-bold text-text-heading hover:bg-surface-secondary ${FOCUS_RING_INSET}`}
      >
        Details
        <ChevronDown className={`h-5 w-5 shrink-0 text-text-muted ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open ? (
        <div className="border-t-2 !border-border-ink bg-surface-secondary">
          <ul className="max-h-44 space-y-2 overflow-y-auto px-4 py-3">
            {lines.map((line, i) => {
              const { text, status } = parseLogLine(line, i === lines.length - 1);
              return (
                <li key={i} className="flex items-start gap-2.5 text-sm leading-snug text-text-primary">
                  <LineIcon status={status} />
                  <span className="min-w-0 break-words">{text}</span>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={copy}
            className={`flex min-h-11 w-full cursor-pointer items-center gap-2 border-t border-border-muted px-4 text-sm font-bold text-text-primary hover:bg-surface-hover ${FOCUS_RING_INSET}`}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            <span role="status">{copied ? "Copied" : "Copy for a bug report"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
