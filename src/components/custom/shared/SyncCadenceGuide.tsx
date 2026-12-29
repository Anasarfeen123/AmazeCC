"use client";

import { useMemo, useState } from "react";
import { BUILT_IN_MODES, loadCadenceOverrides, setCadenceOverride } from "@/lib/sync-engine/sync-modes";
import { SYNC_ITEMS } from "@/lib/sync-engine/syncItems";
import { formatSyncAge, getSyncTimes } from "@/lib/syncTimes";
import { SettingSwitch } from "../header/settings/SettingBox";

/** One switch for each thing the four built-in syncs get. Off leaves it out of all of them. */
export default function SyncCadenceGuide() {
  const [overrides, setOverrides] = useState(() => loadCadenceOverrides());
  const times = getSyncTimes();
  const items = useMemo(() => {
    const used = new Set(BUILT_IN_MODES.flatMap((m) => m.steps.map((s) => s.op)));
    return SYNC_ITEMS.filter((item) => used.has(item.op));
  }, []);

  return items.map((item) => {
    const at = times[item.op];
    return (
      <SettingSwitch
        key={item.op}
        title={item.label}
        hint={typeof at === "number" ? `${item.hint}. Last: ${formatSyncAge(at, Date.now())}` : item.hint}
        checked={overrides[item.op] !== false}
        onChange={(on) => {
          setCadenceOverride(item.op, on);
          setOverrides((prev) => ({ ...prev, [item.op]: on }));
        }}
      />
    );
  });
}
