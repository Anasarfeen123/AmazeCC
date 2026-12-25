"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  GraduationCap,
  LifeBuoy,
  ListChecks,
  Loader2,
  type LucideIcon,
  MessagesSquare,
  Radar,
  RefreshCcw,
  Server,
  ServerCog,
  Wifi,
} from "lucide-react";
import BrandLogo from "@/components/custom/shared/BrandLogo";
import { ToneBadge } from "@/components/custom/shared/primitives";
import { ACTION_BUTTON, SettingBox, SettingLink } from "@/components/custom/header/settings/SettingBox";
import quickLinks from "@/data/quickLinks.json";
import { BACKUP_API_URL, PRIMARY_API_URL } from "@/lib/fetch-utils";
import { type Check, type CheckState, formatPing, statusVerdict, type Verdict } from "@/lib/statusChecks";
import { readLastSyncAt } from "@/lib/sync-engine/sync-session";
import { formatSyncAge } from "@/lib/syncTimes";
import { TONE_ICON_TILE } from "@/lib/uiTokens";
import { getAssetPath } from "@/lib/utils";
import { pingVtopDirectly, VTOP_PORTAL_URL } from "@/lib/vtopHealth";

const BADGE: Record<CheckState, { word: string; tone: string }> = {
  checking: { word: "Checking", tone: "zinc" },
  up: { word: "Working", tone: "emerald" },
  slow: { word: "Slow", tone: "amber" },
  down: { word: "No answer", tone: "red" },
};

const LOOK: Record<Verdict["level"], { icon: LucideIcon; tone: string }> = {
  checking: { icon: Loader2, tone: "zinc" },
  good: { icon: CircleCheck, tone: "emerald" },
  partly: { icon: CircleAlert, tone: "amber" },
  bad: { icon: CircleX, tone: "red" },
};

const WAITING: Check = { state: "checking" };
/** While something is wrong, look again this often. */
const RECHECK_MS = 60_000;

async function timed(run: () => Promise<boolean>): Promise<Check> {
  const t = performance.now();
  try {
    const ok = await run();
    const ms = Math.round(performance.now() - t);
    return { state: !ok ? "down" : ms > 3000 ? "slow" : "up", ms };
  } catch {
    return { state: "down" };
  }
}

async function pingApi(base: string): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${base}/api/status`, { cache: "no-store", signal: ctrl.signal });
    return res.ok;
  } finally {
    clearTimeout(timer);
  }
}

function CheckRow({
  name,
  hint,
  icon: Icon,
  tone,
  check,
}: {
  name: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
  check: Check;
}) {
  const badge = BADGE[check.state];
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-3.5">
      <span
        aria-hidden
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-2 !border-border-ink tone-fill max-[359px]:hidden ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold leading-snug text-text-heading">{name}</span>
        <span className="mt-0.5 block text-sm leading-snug text-text-muted">{hint}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <ToneBadge tone={badge.tone} size="sm" className="!normal-case !tracking-normal">
          {badge.word}
        </ToneBadge>
        {check.ms != null && check.state !== "down" ? (
          <span className="font-mono text-xs tabular-nums text-text-muted">{formatPing(check.ms)}</span>
        ) : null}
      </span>
    </li>
  );
}

/**
 * Public status page (backlog #57): checks run live from the visitor's own
 * device, so "VTOP is down" and "my Wi-Fi is down" read differently.
 */
export default function StatusView() {
  const [main, setMain] = useState<Check>(WAITING);
  const [backup, setBackup] = useState<Check>(WAITING);
  const [vtop, setVtop] = useState<Check>(WAITING);
  const [online, setOnline] = useState(true);
  const [at, setAt] = useState<Date | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const running = useRef(false);

  // `quiet`: the repeat check keeps the last answer on screen until the new one is in.
  const run = useCallback(async (quiet = false) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setLastSync(readLastSyncAt());
    setOnline(navigator.onLine);
    if (!quiet) {
      setMain(WAITING);
      setBackup(WAITING);
      setVtop(WAITING);
    }
    const show = (set: (c: Check) => void) => (c: Check) => {
      if (!quiet) set(c);
      return c;
    };
    const [m, b, v] = await Promise.all([
      timed(() => pingApi(PRIMARY_API_URL)).then(show(setMain)),
      timed(() => pingApi(BACKUP_API_URL)).then(show(setBackup)),
      timed(() => pingVtopDirectly(6000)).then(show(setVtop)),
    ]);
    setMain(m);
    setBackup(b);
    setVtop(v);
    setAt(new Date());
    setBusy(false);
    running.current = false;
  }, []);

  useEffect(() => {
    void run();
    const back = () => void run();
    const gone = () => setOnline(false);
    window.addEventListener("online", back);
    window.addEventListener("offline", gone);
    return () => {
      window.removeEventListener("online", back);
      window.removeEventListener("offline", gone);
    };
  }, [run]);

  const verdict = statusVerdict({ online, main, backup, vtop });
  const wrong = verdict.level === "bad" || verdict.level === "partly";
  useEffect(() => {
    if (!wrong) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) void run(true);
    }, RECHECK_MS);
    return () => window.clearInterval(id);
  }, [wrong, run]);

  const { icon: Icon, tone } = LOOK[verdict.level];

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-5 text-text-primary sm:px-6 sm:pt-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo size="md" />
          <a href={getAssetPath("/")} className={`${ACTION_BUTTON} bg-highlight text-highlight-foreground`}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Open the app
          </a>
        </header>

        <div className="px-1 pt-2">
          <h1 className="font-title text-3xl font-extrabold text-text-heading sm:text-4xl">Status</h1>
          <p className="mt-1 text-sm text-text-muted">Is it AmazeCC, VTOP or your internet?</p>
        </div>

        <section
          aria-label="Result"
          className="overflow-hidden rounded-[18px] border-[3px] !border-border-ink bg-surface shadow-brutal-lg"
        >
          <div
            role="status"
            className={`flex items-start gap-4 p-5 tone-fill sm:items-center sm:p-6 ${TONE_ICON_TILE[tone]}`}
          >
            <Icon
              className={`h-10 w-10 shrink-0 sm:h-14 sm:w-14 ${verdict.level === "checking" ? "animate-spin motion-reduce:animate-none" : ""}`}
              strokeWidth={2.2}
              aria-hidden
            />
            <div className="min-w-0">
              <h2 className="font-title text-2xl font-extrabold leading-tight sm:text-3xl">{verdict.title}</h2>
              <p className="mt-1.5 text-base leading-relaxed">{verdict.text}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] !border-border-ink p-4 sm:px-6">
            <p className="flex items-center gap-2 text-sm text-text-muted">
              <Clock className="h-4 w-4 shrink-0" aria-hidden />
              {at
                ? `Checked at ${at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${wrong ? ". Checks again every minute." : ""}`
                : "First check is running"}
            </p>
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={`${ACTION_BUTTON} w-full bg-primary text-primary-foreground sm:w-auto`}
            >
              <RefreshCcw className={`h-4 w-4 ${busy ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
              {busy ? "Checking" : "Check again"}
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <SettingBox name="What we checked" icon={Radar} tone="sky">
            <ul className="divide-y divide-border-muted">
              <CheckRow
                name="Your internet"
                hint="This device's connection."
                icon={Wifi}
                tone="sky"
                check={{ state: online ? "up" : "down" }}
              />
              <CheckRow name="AmazeCC" hint="Signs you in and syncs." icon={Server} tone="emerald" check={main} />
              <CheckRow
                name="Backup server"
                hint="Takes over if AmazeCC fails."
                icon={ServerCog}
                tone="violet"
                check={backup}
              />
              <CheckRow
                name="VTOP"
                hint="VIT's site, where your data comes from."
                icon={GraduationCap}
                tone="amber"
                check={vtop}
              />
            </ul>
          </SettingBox>

          <div className="space-y-5">
            {verdict.steps.length > 0 ? (
              <SettingBox name="What you can do" icon={ListChecks} tone="amber">
                <ol className="space-y-3 p-4">
                  {verdict.steps.map((step, i) => (
                    <li key={step} className="flex gap-3 text-base leading-relaxed text-text-primary">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border-2 !border-border-ink bg-highlight font-mono text-sm font-bold text-highlight-foreground">
                        {i + 1}
                      </span>
                      <span className="min-w-0">{step}</span>
                    </li>
                  ))}
                </ol>
              </SettingBox>
            ) : null}
            <SettingBox
              name="Still stuck?"
              icon={LifeBuoy}
              tone="red"
              note={
                lastSync
                  ? `This device last synced ${formatSyncAge(lastSync, Date.now())}. The checks above run from this device.`
                  : "The checks above run from this device, so a friend may see something different."
              }
            >
              <SettingLink
                title="Open VTOP"
                hint="See if VIT's site loads for you."
                icon={GraduationCap}
                tone="amber"
                href={VTOP_PORTAL_URL}
              />
              <SettingLink
                title="Ask in the WhatsApp community"
                hint="Others may be seeing the same thing."
                icon={MessagesSquare}
                tone="emerald"
                href={quickLinks.whatsapp}
              />
            </SettingBox>
          </div>
        </div>
      </div>
    </main>
  );
}
