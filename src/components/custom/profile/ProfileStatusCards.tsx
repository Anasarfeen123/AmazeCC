import { useState, useEffect } from "react";
import { Skeleton } from "@amazecontinuityprojects/amazeui";
import { syncEngine } from "@/lib/sync-engine";
import { FolderCheck } from "lucide-react";
import { SettingBox, SettingLine, SettingLink } from "../header/settings/SettingBox";

interface StatusRecord {
  id: string;
  title: string;
  hint: string;
  value: string;
  /** VIT expects it and VTOP doesn't have it. */
  missing?: boolean;
  opens?: boolean;
}

/** What VTOP has on file for the student, with anything missing first. */

export default function ProfileStatusCards({
  creds,
  refreshKey,
  hosteller = false,
  onCardClick,
}: {
  creds: any;
  refreshKey: number;
  hosteller?: boolean;
  onCardClick: (id: string) => void;
}) {
  const [whoami, setWhoami] = useState<any>(null);
  const [reg, setReg] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!creds) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        let w: any = null;
        if (refreshKey === 0) {
          try {
            const cached = localStorage.getItem("cache_whoami") || localStorage.getItem("uni_cc_generic_whoami:{}");
            if (cached) w = JSON.parse(cached);
          } catch {}
        }
        if (!w || refreshKey > 0) {
          try {
            w = await syncEngine.sync("whoami");
          } catch {
            w = null;
          }
          if (w && !w.error) {
            try {
              localStorage.setItem("cache_whoami", JSON.stringify(w));
            } catch {}
          }
        }
        if (cancelled) return;
        setWhoami(w);

        // registration schedule comes from unified FFCS op (single ffcs all call + adapters/distribution).
        // Mount reads the cache only — /api/ffcs costs a VTOP round trip, so it must never fire just
        // because the profile page mounted. An explicit refresh (refreshKey > 0) always fetches fresh.
        const readCachedReg = () => {
          try {
            const cachedReg =
              localStorage.getItem("cache_registration_schedule") ||
              localStorage.getItem("cache_registration-schedule");
            return cachedReg ? JSON.parse(cachedReg) : null;
          } catch {
            return null;
          }
        };
        let regRes: any = refreshKey === 0 ? readCachedReg() : null;
        if (refreshKey > 0) {
          try {
            const ffcsRes: any = await syncEngine.sync("ffcs", {});
            regRes = ffcsRes?.registrationSchedule || ffcsRes;
          } catch {
            regRes = readCachedReg();
          }
        }
        if (!cancelled) setReg(regRes);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, creds]);

  const ept = whoami?.eptSchedule ?? null;
  const day = whoami?.dayboarder ?? null;
  const rank = whoami?.ranks?.[0]?.rank != null ? String(whoami.ranks[0].rank) : null;
  const apaar = whoami?.apaar ?? null;
  const bank = whoami?.bank ?? null;

  const hasEpt = ept?.tables?.length > 0 && ept.tables.some((t: any) => t.rows?.length > 0);
  const hasReg = reg?.tables?.length > 0 && reg.tables.some((t: any) => t.rows?.length > 0);
  const hasBank = !!(
    bank?.name ||
    bank?.branch ||
    bank?.address ||
    (Array.isArray(bank?.fields) && bank.fields.some((f: any) => f?.value && String(f.value).trim().length > 0))
  );
  const hasDay = !!(
    day?.fields && Object.values(day.fields).some((f: any) => f?.value && String(f.value).trim().length > 0)
  );
  const hasApaar =
    apaar?.hasApaar === true ||
    (Array.isArray(apaar?.fields) && apaar.fields.length > 0) ||
    (Array.isArray(apaar?.tables) && apaar.tables.some((t: any) => t.rows?.length > 0));

  const eptCount = hasEpt ? ept.tables.reduce((sum: number, t: any) => sum + (t.rows?.length || 0), 0) : 0;

  if (loading) {
    return (
      <SettingBox name="Records" icon={FolderCheck} tone="amber">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2 px-4 py-4" aria-hidden>
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-52 rounded" />
          </div>
        ))}
      </SettingBox>
    );
  }

  // Bank and APAAR are things VIT wants from everyone; the day scholar form only from day scholars.
  const records: StatusRecord[] = [
    {
      id: "bank",
      title: "Bank details",
      hint: hasBank ? "Used for fee refunds." : "Add them in VTOP to get fee refunds.",
      value: hasBank ? "On file" : "Missing",
      missing: !hasBank,
      opens: true,
    },
    ...(hosteller && !hasDay
      ? []
      : [
          {
            id: "day",
            title: "Day scholar details",
            hint: hasDay ? "Where you stay outside campus." : "VTOP has no address for you yet.",
            value: hasDay ? "On file" : "Missing",
            missing: !hasDay,
            opens: true,
          },
        ]),
    {
      id: "apaar",
      title: "APAAR / ABC ID",
      hint: hasApaar ? "Your national credit account is linked." : "Link your national credit account in VTOP.",
      value: hasApaar ? "Linked" : "Not linked",
      missing: !hasApaar,
    },
    {
      id: "reg",
      title: "Course registration",
      hint: "Your registration time slot.",
      value: hasReg ? "Slot given" : "No slot yet",
      opens: true,
    },
    {
      id: "ept",
      title: "English Proficiency Test",
      hint: "Your EPT date and hall.",
      value: hasEpt ? `${eptCount} scheduled` : "None",
      opens: true,
    },
    ...(rank ? [{ id: "rank", title: "VITEEE rank", hint: "From your entrance exam.", value: rank }] : []),
  ];
  records.sort((a, b) => Number(!!b.missing) - Number(!!a.missing));
  const missing = records.filter((r) => r.missing).length;

  return (
    <SettingBox
      name="Records"
      icon={FolderCheck}
      tone="amber"
      note={
        missing ? `${missing} ${missing === 1 ? "needs" : "need"} your attention.` : "Nothing needs your attention."
      }
    >
      {records.map((r) => {
        const value = (
          <span
            className={`inline-block rounded-[6px] border-2 border-border-ink px-1.5 py-0.5 font-mono text-xs font-bold ${
              r.missing ? "bg-warning-surface text-warning-foreground" : "bg-surface-secondary text-text-primary"
            }`}
          >
            {r.value}
          </span>
        );
        return r.opens ? (
          <SettingLink key={r.id} title={r.title} hint={r.hint} value={value} onClick={() => onCardClick(r.id)} />
        ) : (
          <SettingLine key={r.id} title={r.title} hint={r.hint}>
            {value}
          </SettingLine>
        );
      })}
    </SettingBox>
  );
}
