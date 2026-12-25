"use client";

import { useEffect, useState } from "react";
import { Database, HardDrive, RefreshCcw, RotateCcw, Server, SlidersHorizontal, Trash2, Wrench } from "lucide-react";
import LocalDataBackupCard from "../LocalDataBackupCard";
import { ConfirmSheet, SettingBox, SettingLink } from "./SettingBox";
import type { SettingsScreen } from "./sections";

/** "820 KB", "12.4 MB". */
export function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Everything this site keeps in the browser: saved data plus the offline copy of the app. */
async function spaceUsed(): Promise<number> {
  let local = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) ?? "";
    local += 2 * (key.length + (localStorage.getItem(key)?.length ?? 0));
  }
  const rest = await navigator.storage?.estimate?.().catch(() => null);
  return local + (rest?.usage ?? 0);
}

type Ask = "settings" | "reload" | "clear";

const ASK: Record<Ask, { title: string; text: string; action: string }> = {
  settings: {
    title: "Reset all settings?",
    text: "Every setting goes back to how it was at first. Your data, logins, tasks, semester, hostel choice and theme stay.",
    action: "Reset settings",
  },
  reload: {
    title: "Download your data again?",
    text: "AmazeCC fetches your data from VTOP again. You stay signed in, and your tasks and plans are kept.",
    action: "Download again",
  },
  clear: {
    title: "Clear everything on this device?",
    text: "This removes your logins, saved data, tasks and plans from this device. You need to sign in again. It can't be undone.",
    action: "Clear everything",
  },
};

export default function AdvancedSettings({
  serverName,
  go,
  onResetSettings,
  onReloadData,
  onClearAll,
}: {
  serverName: string;
  go: (screen: SettingsScreen) => void;
  onResetSettings: () => void;
  onReloadData: () => void;
  onClearAll: () => void;
}) {
  const [used, setUsed] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => {
    void spaceUsed().then((bytes) => setUsed(sizeText(bytes)));
  }, []);
  const run = { settings: onResetSettings, reload: onReloadData, clear: onClearAll };

  return (
    <div className="space-y-5">
      <SettingBox name="Storage" icon={HardDrive} tone="sky">
        <SettingLink
          title="Space used"
          hint="Your saved data and the copy that works offline. Tap to see what is saved."
          icon={Database}
          tone="sky"
          value={used}
          onClick={() => go("storage")}
        />
      </SettingBox>

      <LocalDataBackupCard />

      <SettingBox name="Connection" icon={Server} tone="violet">
        <SettingLink
          title="Servers"
          hint="Which AmazeCC server is tried first. You rarely need this."
          icon={SlidersHorizontal}
          tone="violet"
          value={serverName}
          onClick={() => go("servers")}
        />
      </SettingBox>

      <SettingBox name="Fix or start over" icon={Wrench} tone="amber">
        <SettingLink
          title="Download my data again"
          hint="Fixes missing or wrong data. You stay signed in."
          icon={RefreshCcw}
          tone="emerald"
          onClick={() => setAsk("reload")}
        />
        <SettingLink
          title="Reset settings"
          hint="Puts every setting back. Your data stays."
          icon={RotateCcw}
          tone="amber"
          onClick={() => setAsk("settings")}
        />
        <SettingLink
          danger
          title="Clear everything on this device"
          hint="Removes all saved data and signs you out."
          icon={Trash2}
          tone="red"
          onClick={() => setAsk("clear")}
        />
      </SettingBox>

      {ask ? (
        <ConfirmSheet id="settings-start-over" {...ASK[ask]} onConfirm={run[ask]} onClose={() => setAsk(null)} />
      ) : null}
    </div>
  );
}
