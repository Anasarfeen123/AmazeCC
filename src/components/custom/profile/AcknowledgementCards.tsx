"use client";
import { useState, useEffect } from "react";
import { Skeleton } from "@amazecontinuityprojects/amazeui";
import { api, syncEngine } from "@/lib/sync-engine";
import { FileText } from "lucide-react";
import { SettingBox, SettingLine } from "../header/settings/SettingBox";

export default function AcknowledgementCards({ creds, refreshKey }: { creds: any; refreshKey: number }) {
  const [ack, setAck] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!creds) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        let w: any = null;
        if (refreshKey === 0) {
          try {
            const cached = localStorage.getItem("cache_whoami");
            if (cached) w = JSON.parse(cached);
          } catch {}
        }
        if (!w || refreshKey > 0) {
          try {
            w = await syncEngine.sync("whoami");
          } catch {
            w = null;
          }
          if (!w) {
            try {
              w = await api("whoami", { method: "POST", auth: "vtop" } as any);
            } catch {}
          }
          if (w && !w.error) {
            try {
              localStorage.setItem("cache_whoami", JSON.stringify(w));
            } catch {}
          }
        }
        if (!cancelled) setAck(w?.acknowledgement ?? null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, creds]);

  if (loading) return <Skeleton className="h-32 w-full rounded-[16px]" />;

  const docs = Array.isArray(ack?.documents) ? ack.documents : [];
  if (!docs.length) return null;

  return (
    <SettingBox name="Documents" icon={FileText} tone="violet" note="What you handed in when you joined VIT.">
      {docs.map((doc: any, idx: number) => {
        const status = doc?.status || "";
        const done = /submitted|verified|accepted/i.test(status) && !/not\s/i.test(status);
        return (
          <SettingLine key={idx} title={doc?.documentName || doc?.serialNo || "Document"}>
            <span
              className={`inline-block rounded-[6px] border-2 border-border-ink px-1.5 py-0.5 font-mono text-xs font-bold ${
                done ? "bg-success-surface text-success-foreground" : "bg-warning-surface text-warning-foreground"
              }`}
            >
              {status || "Pending"}
            </span>
          </SettingLine>
        );
      })}
    </SettingBox>
  );
}
