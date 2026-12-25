"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowUp, ListOrdered, Wrench } from "lucide-react";
import { getMountOrder, listMounts, preferMount, resetMountOrder, setMountOrder } from "@/lib/apis/registry";
import { BACKUP_API_URL, getActiveApiUrl, hasBackupApi, switchApiHost, type ApiHostChoice } from "@/lib/fetch-utils";
import { isUniccAllowed, subscribeUniccPermission, withdrawUniccPermission } from "@/lib/uniccPermission";
import { FIELD_INPUT } from "@/lib/uiTokens";
import { SegmentedControl } from "../../shared/primitives";
import { ACTION_BUTTON, SettingBox } from "./SettingBox";

/** What the app is pointed at now, read from storage so it is right after a reload. */
export function readApiChoice(): ApiHostChoice {
  try {
    if (localStorage.getItem("amazecc_custom_api_url")) return "custom";
    if (localStorage.getItem("amazecc_active_api_url") === BACKUP_API_URL) return "backup";
  } catch {}
  return "default";
}

export default function ServerSettings({ onChanged }: { onChanged: (choice: ApiHostChoice) => void }) {
  const [choice, setChoice] = useState<ApiHostChoice>(readApiChoice);
  const [url, setUrl] = useState(() => localStorage.getItem("amazecc_custom_api_url") || "");
  const [order, setOrder] = useState<string[]>(() => getMountOrder());
  const uniccAllowed = useSyncExternalStore(subscribeUniccPermission, isUniccAllowed, () => false);

  const apply = (next: ApiHostChoice, customUrl?: string) => {
    switchApiHost(next, customUrl);
    setChoice(next);
    onChanged(next);
    // Keep the server order in step with the older single-host switch.
    if (next === "default") preferMount("legacy");
    if (next === "backup") preferMount("hono");
    setOrder(getMountOrder());
  };
  const move = (from: number, to: number) => {
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setMountOrder(next);
    setOrder(getMountOrder());
  };
  const small = `${ACTION_BUTTON} !px-3 bg-surface text-text-primary`;

  return (
    <div className="space-y-5">
      <SettingBox
        name="Server order"
        icon={ListOrdered}
        tone="violet"
        note="The first one is used. The next is tried only if that one is down."
      >
        {listMounts().map((m, i) => (
          <div key={m.id} className="space-y-3 px-4 py-3.5">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-text-heading">{i + 1}</span>
              <span className="min-w-0">
                <span className="block text-base font-bold text-text-heading">{m.name}</span>
                <span className="block break-all font-mono text-xs text-text-muted">{m.baseUrl}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {i > 0 ? (
                <button
                  type="button"
                  className={small}
                  onClick={() => {
                    if (m.id === "legacy") apply("default");
                    else if (m.id === "hono") apply("backup");
                    else {
                      preferMount(m.id);
                      setOrder(getMountOrder());
                    }
                  }}
                >
                  Use first
                </button>
              ) : null}
              <button
                type="button"
                className={small}
                aria-label={`Move ${m.name} up`}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                className={small}
                aria-label={`Move ${m.name} down`}
                disabled={i === order.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-2.5 p-4">
          <button
            type="button"
            className={small}
            onClick={() => {
              resetMountOrder();
              apply("default");
            }}
          >
            Reset order
          </button>
          {uniccAllowed ? (
            <button type="button" className={small} onClick={withdrawUniccPermission}>
              Stop allowing UniCC
            </button>
          ) : null}
        </div>
      </SettingBox>

      <SettingBox
        name="Your own server"
        icon={Wrench}
        tone="zinc"
        note="Only for developers. Don't type an address someone sent you: that server would see your data."
      >
        <div className="space-y-3 p-4">
          <SegmentedControl
            grow
            value={choice}
            onChange={(next) => (next === "custom" ? setChoice("custom") : apply(next))}
            options={[
              { value: "default", label: "Default" },
              ...(hasBackupApi() ? [{ value: "backup" as ApiHostChoice, label: "Backup" }] : []),
              { value: "custom", label: "Custom" },
            ]}
          />
          {choice === "custom" ? (
            <div className="flex gap-2.5">
              <input
                type="url"
                aria-label="Server address"
                placeholder="https://api.amazecc.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className={`${FIELD_INPUT} min-w-0 flex-1`}
              />
              <button
                type="button"
                disabled={!url.trim()}
                onClick={() => apply("custom", url.trim())}
                className={`${ACTION_BUTTON} bg-primary text-primary-foreground`}
              >
                Save
              </button>
            </div>
          ) : null}
          <p className="text-sm text-text-muted">
            In use: <span className="break-all font-mono text-xs">{getActiveApiUrl()}</span>
          </p>
        </div>
      </SettingBox>
    </div>
  );
}
