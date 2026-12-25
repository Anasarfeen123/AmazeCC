"use client";

import { useState } from "react";
import {
  RefreshCcw,
  Calendar,
  Info,
  PlusCircle,
  Clock,
  FileText,
  Check,
  Copy,
  ExternalLink,
  Bookmark,
  X,
} from "lucide-react";
import { Button } from "@amazecontinuityprojects/amazeui";
import BottomSheet from "../shared/BottomSheet";
import { AnimatePresence } from "framer-motion";
import { ToneBadge } from "../shared/primitives";
import { SettingBox } from "../header/settings/SettingBox";
import { formatClock } from "@/lib/timeUtils";
import SelectField from "../shared/primitives/SelectField";
import {
  FIELD_INPUT,
  FOCUS_RING,
  GHOST_BUTTON,
  ICON_WELL,
  OPTION_PICKER_TRIGGER,
  PRIMARY_BUTTON,
  SECTION_TITLE,
  TEXT_CAPTION,
  TONE_ICON_TILE,
} from "@/lib/uiTokens";
import { VTOP_HOSTEL_URL } from "./hostelContactData";
import {
  BUILT_IN_TEMPLATES,
  readLeaveTemplates,
  removeLeaveTemplate,
  saveLeaveTemplate,
  type LeaveTemplate,
} from "@/lib/leaveTemplates";

interface LeaveDisplayProps {
  leaveData: any[];
  handleHostelDetailsFetch: () => void;
}

type LeaveForm = {
  type: string;
  from: string;
  to: string;
  place: string;
  reason: string;
};

const EMPTY_FORM: LeaveForm = { type: "Outing", from: "", to: "", place: "", reason: "" };

/** Readable summary put on the clipboard when VTOP cannot be prefilled. */
function leaveDetailsText(f: LeaveForm) {
  const typeLabel: Record<string, string> = {
    Outing: "Non-working Day Outing",
    Home: "Home Leave",
    Emergency: "Emergency Leave",
  };
  return [
    "Leave / outing request (prepared in AmazeCC — submit on VTOP)",
    `Type: ${typeLabel[f.type] || f.type}`,
    `From: ${f.from}`,
    `To: ${f.to}`,
    `Place of visit: ${f.place}`,
    `Reason: ${f.reason}`,
  ].join("\n");
}

/** "12-NOV-2026 09:00" as "12 Nov, 9:00 AM"; anything else is shown as it came. */
function leaveWhen(raw: unknown): string {
  const m = /^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ](\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(
    String(raw ?? "").trim(),
  );
  if (!m) return String(raw ?? "").trim() || "Not given";
  const day = `${Number(m[1])} ${m[2][0].toUpperCase()}${m[2].slice(1).toLowerCase()}`;
  return m[4] ? `${day}, ${formatClock(Number(m[4]) * 60 + Number(m[5]))}` : day;
}

function leaveStatus(raw: unknown): { text: string; tone: string } {
  const s = String(raw ?? "").toUpperCase();
  if (s.includes("PENDING")) return { text: "Waiting", tone: "amber" };
  if (s.includes("CANCEL")) return { text: "Cancelled", tone: "zinc" };
  if (s.includes("APPROVED")) return { text: "Approved", tone: "emerald" };
  if (!s || s.includes("CLOSED")) return { text: "Closed", tone: "emerald" };
  if (s.includes("REJECT")) return { text: "Rejected", tone: "red" };
  return { text: String(raw), tone: "red" };
}

const sentence = (v: unknown) => {
  const t = String(v ?? "").trim();
  return t && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t;
};

function LeaveRow({ leave }: { leave: any }) {
  const status = leaveStatus(leave.status);
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-base font-bold leading-snug text-text-heading">
          {sentence(leave.leaveType) || "Leave"}
        </p>
        <ToneBadge tone={status.tone}>{status.text}</ToneBadge>
      </div>
      <p className="mt-1 text-sm text-text-primary">
        {leaveWhen(leave.from)} to {leaveWhen(leave.to)}
      </p>
      <p className="mt-0.5 text-sm text-text-muted">
        {[leave.visitPlace, leave.reason, leave.leaveId].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}

export default function LeaveDisplay({ leaveData, handleHostelDetailsFetch }: LeaveDisplayProps) {
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState<LeaveForm>(EMPTY_FORM);
  const [templates, setTemplates] = useState<LeaveTemplate[]>(() =>
    typeof window === "undefined" ? [] : readLeaveTemplates(),
  );
  const [savedTemplate, setSavedTemplate] = useState(false);
  const applyTemplate = (t: LeaveTemplate) =>
    setApplyForm((prev) => ({ ...prev, type: t.type, place: t.place, reason: t.reason }));
  /** The prepared (not submitted) request shown in the result panel. */
  const [prepared, setPrepared] = useState<LeaveForm | null>(null);
  const [copied, setCopied] = useState(false);

  // No leave yet still shows the page: applying for the first one starts here.
  const leaves = leaveData ?? [];

  /** "12-NOV-2026 09:00", read by hand: Safari does not parse it. Without a time, `end` means the end of that day. */
  const parseDate = (raw: string, end = false) => {
    const [day, monthStr, year, time] = String(raw ?? "").split(/[-/ ]+/);
    const month = new Date(`${monthStr} 1, 2000`).getMonth();
    if (!year || Number.isNaN(month)) return new Date(raw);
    const [h, m] = (time ?? (end ? "23:59" : "0:00")).split(":").map(Number);
    return new Date(Number(year), month, parseInt(day), h || 0, m || 0);
  };

  const now = new Date();

  // Active / Upcoming / Recent leaves (last 3 days)
  const activeLeaves = leaves.filter((leave) => {
    const from = parseDate(leave.from);
    const to = parseDate(leave.to, true);
    const daysSinceEnd = (now.getTime() - to.getTime()) / (1000 * 60 * 60 * 24);
    return (from <= now && now <= to) || from > now || (daysSinceEnd > 0 && daysSinceEnd <= 3);
  });

  const pastLeaves = leaves.filter(
    (leave) => !activeLeaves.includes(leave) && !leave.status?.toUpperCase().includes("PENDING"),
  );

  // Pending leaves
  const pendingLeaves = leaves.filter((leave) => leave.status?.toUpperCase().includes("PENDING"));

  // Shown once: a pending leave that is also coming up stays in "Now and next".
  const waitingLeaves = pendingLeaves.filter((leave) => !activeLeaves.includes(leave));

  /** Prepare the request in-app. Submission stays on VTOP (session tokens). */
  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPrepared({ ...applyForm });
    setSavedTemplate(false);
    setCopied(false);
  };

  const handleCopyDetails = async () => {
    if (!prepared) return;
    try {
      await navigator.clipboard?.writeText(leaveDetailsText(prepared));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  /** Closing never clears `applyForm`, so the draft is retained. */
  const closeSheet = () => {
    setShowApplyModal(false);
    setPrepared(null);
    setCopied(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="font-title text-[28px] sm:text-[36px] font-extrabold text-text-heading leading-[1.05]">
            Leave and outings
          </h1>
          <p className="mt-1 text-sm text-text-muted">See what is approved, and get a new request ready.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setShowApplyModal(true)} className={PRIMARY_BUTTON}>
            <PlusCircle className="h-4 w-4" aria-hidden /> Apply
          </button>
          <button type="button" onClick={handleHostelDetailsFetch} className={GHOST_BUTTON}>
            <RefreshCcw className="h-4 w-4" aria-hidden /> Refresh
          </button>
        </div>
      </div>

      <SettingBox name="Now and next" icon={Calendar} tone="emerald">
        {activeLeaves.length > 0 ? (
          activeLeaves.map((leave, i) => <LeaveRow key={leave.leaveId ?? i} leave={leave} />)
        ) : (
          <p className="px-4 py-3.5 text-base text-text-muted">No leave or outing coming up.</p>
        )}
      </SettingBox>

      {waitingLeaves.length > 0 ? (
        <SettingBox name="Waiting for approval" icon={Clock} tone="amber">
          {waitingLeaves.map((leave, i) => (
            <LeaveRow key={leave.leaveId ?? i} leave={leave} />
          ))}
        </SettingBox>
      ) : null}

      <SettingBox name="Good to know" icon={Info} tone="sky">
        {[
          ["Be back by 8:30 PM", "That is the return time for outings."],
          ["Apply a day before", "Send the request at least 24 hours before you leave."],
          ["Home leave needs a parent", "They get an SMS or email to approve it."],
        ].map(([title, hint]) => (
          <div key={title} className="px-4 py-3.5">
            <p className="text-base font-bold leading-snug text-text-heading">{title}</p>
            <p className="mt-0.5 text-sm leading-snug text-text-muted">{hint}</p>
          </div>
        ))}
      </SettingBox>

      {pastLeaves.length > 0 ? (
        <SettingBox name="Earlier" icon={FileText} tone="violet">
          {pastLeaves.map((leave, i) => (
            <LeaveRow key={leave.leaveId ?? i} leave={leave} />
          ))}
        </SettingBox>
      ) : null}

      {/* Apply Leave Sheet */}
      <AnimatePresence>
        {showApplyModal && (
          <BottomSheet
            onClose={closeSheet}
            overlayId="hostel-apply-leave"
            maxWidth="max-w-md"
            title="Apply for leave or outing"
            closeLabel="Close leave form"
          >
            {prepared ? (
              /* ── In-app result panel: no alert(), VTOP still submits ── */
              <div className="space-y-4 text-sm pt-1" role="status" aria-live="polite">
                <div className={`${ICON_WELL} ${TONE_ICON_TILE.emerald}`}>
                  <Check size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className={SECTION_TITLE}>Request prepared — VTOP must submit it</h3>
                  <p className={`${TEXT_CAPTION} font-medium`}>
                    AmazeCC has prepared the details below. Direct submission is restricted by VTOP session tokens, so
                    open VTOP to file the request. Your draft stays here if you close this sheet.
                  </p>
                </div>

                <div className="rounded-2xl border border-border-muted bg-surface-secondary p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="text-text-muted">Type</span>
                    <span className="font-bold text-text-primary text-right">{prepared.type}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-text-muted">From</span>
                    <span className="font-bold text-text-primary tabular-nums text-right">{prepared.from}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-text-muted">To</span>
                    <span className="font-bold text-text-primary tabular-nums text-right">{prepared.to}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-text-muted">Place</span>
                    <span className="font-bold text-text-primary text-right">{prepared.place}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-text-muted">Reason</span>
                    <span className="font-bold text-text-primary text-right max-w-[65%]">{prepared.reason}</span>
                  </div>
                </div>

                {/* Prefilled VTOP link carries the request details as query params;
                  the copy fallback below is the reliable path if VTOP ignores them. */}
                <a
                  href={`${VTOP_HOSTEL_URL}?module=hostel&leaveType=${encodeURIComponent(prepared.type)}&from=${encodeURIComponent(prepared.from)}&to=${encodeURIComponent(prepared.to)}&place=${encodeURIComponent(prepared.place)}&reason=${encodeURIComponent(prepared.reason)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${PRIMARY_BUTTON} w-full justify-center ${FOCUS_RING}`}
                >
                  Open VTOP with details
                  <ExternalLink size={14} />
                </a>

                <button
                  type="button"
                  onClick={handleCopyDetails}
                  className={`${GHOST_BUTTON} w-full justify-center ${FOCUS_RING}`}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Details copied" : "Copy details instead"}
                </button>

                <button
                  type="button"
                  disabled={savedTemplate}
                  onClick={() => {
                    setTemplates(
                      saveLeaveTemplate({
                        name: `${prepared.type === "Home" ? "Home" : prepared.type} · ${prepared.place}`,
                        type: prepared.type,
                        place: prepared.place,
                        reason: prepared.reason,
                      }),
                    );
                    setSavedTemplate(true);
                  }}
                  className={`${GHOST_BUTTON} w-full justify-center ${FOCUS_RING}`}
                >
                  {savedTemplate ? <Check size={14} /> : <Bookmark size={14} />}
                  {savedTemplate ? "Saved as a template" : "Save as template"}
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPrepared(null);
                      setCopied(false);
                    }}
                    className={`${GHOST_BUTTON} flex-1 justify-center ${FOCUS_RING}`}
                  >
                    Edit request
                  </button>
                  <button
                    type="button"
                    onClick={closeSheet}
                    className={`${GHOST_BUTTON} flex-1 justify-center ${FOCUS_RING}`}
                  >
                    Done — keep draft
                  </button>
                </div>
                <p className="text-xs text-text-muted text-center">
                  Return here any time — closing keeps what you typed.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4 text-xs pt-1">
                {/* One tap fills type, place and reason (backlog #49). */}
                <div className="space-y-1.5">
                  <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-muted">Templates</p>
                  <div className="flex flex-wrap gap-2">
                    {[...templates, ...BUILT_IN_TEMPLATES].map((t) => (
                      <span key={t.id} className="inline-flex items-stretch">
                        <button
                          type="button"
                          onClick={() => applyTemplate(t)}
                          className={`min-h-10 cursor-pointer border-2 border-border-ink bg-surface px-3 text-sm font-semibold text-text-primary brutal-press ${
                            t.builtIn ? "rounded-[10px]" : "rounded-l-[10px] border-r-0"
                          }`}
                        >
                          {t.name}
                        </button>
                        {t.builtIn ? null : (
                          <button
                            type="button"
                            onClick={() => setTemplates(removeLeaveTemplate(t.id))}
                            aria-label={`Delete template ${t.name}`}
                            className="min-h-10 cursor-pointer rounded-r-[10px] border-2 border-border-ink bg-surface-secondary px-2 text-text-muted hover:text-danger-foreground"
                          >
                            <X size={14} aria-hidden />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-text-secondary">Leave / Outing Type</label>
                  <SelectField
                    value={applyForm.type}
                    onChange={(val) => setApplyForm((prev) => ({ ...prev, type: val }))}
                    options={[
                      { value: "Outing", label: "Non-working Day Outing" },
                      { value: "Home", label: "Home Leave" },
                      { value: "Emergency", label: "Emergency Leave" },
                    ]}
                    searchable={false}
                    stacked
                    role="group"
                    aria-label="Leave type"
                    className={OPTION_PICKER_TRIGGER}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="leave-from" className="font-bold text-text-secondary">
                      From Date / Time
                    </label>
                    <input
                      id="leave-from"
                      type="datetime-local"
                      value={applyForm.from}
                      onChange={(e) => setApplyForm((prev) => ({ ...prev, from: e.target.value }))}
                      className={FIELD_INPUT}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="leave-to" className="font-bold text-text-secondary">
                      To Date / Time
                    </label>
                    <input
                      id="leave-to"
                      type="datetime-local"
                      value={applyForm.to}
                      onChange={(e) => setApplyForm((prev) => ({ ...prev, to: e.target.value }))}
                      className={FIELD_INPUT}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="leave-place" className="font-bold text-text-secondary">
                    Place of Visit
                  </label>
                  <input
                    id="leave-place"
                    type="text"
                    placeholder="Chennai, etc."
                    value={applyForm.place}
                    onChange={(e) => setApplyForm((prev) => ({ ...prev, place: e.target.value }))}
                    className={FIELD_INPUT}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="leave-reason" className="font-bold text-text-secondary">
                    Reason
                  </label>
                  <textarea
                    id="leave-reason"
                    rows={3}
                    placeholder="State your reason clearly..."
                    value={applyForm.reason}
                    onChange={(e) => setApplyForm((prev) => ({ ...prev, reason: e.target.value }))}
                    className={`${FIELD_INPUT} h-auto`}
                    required
                  />
                </div>

                <Button type="submit" className={`w-full ${PRIMARY_BUTTON} justify-center font-bold`}>
                  Prepare Request
                </Button>
              </form>
            )}
          </BottomSheet>
        )}
      </AnimatePresence>
    </div>
  );
}
