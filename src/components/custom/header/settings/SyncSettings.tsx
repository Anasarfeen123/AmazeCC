"use client";

import { Clock, Layers, RefreshCcw, Sliders, Star } from "lucide-react";
import { listModes, resolveMode, type SyncMode } from "@/lib/sync-engine/sync-modes";
import SyncCadenceGuide from "../../shared/SyncCadenceGuide";
import SyncLogCard from "../../shared/SyncLogCard";
import { SyncModeEditorContent } from "../../shared/SyncModeEditor";
import { SelectField } from "../../shared/primitives";
import { SettingBox, SettingLine, SettingLink, SettingSwitch } from "./SettingBox";
import type { SettingsScreen } from "./sections";
import type { SettingsPageProps } from "./types";

const EXTRAS = [
  { key: "syncExcRegistration", title: "Extra-curricular", hint: "Clubs, chapters and EXC credits." },
  { key: "syncMinorHonour", title: "Minors and honours", hint: "Courses that count towards a minor or honours." },
  { key: "syncCourseCompletion", title: "Course completion", hint: "Courses and credits you have finished." },
] as const;

export default function SyncSettings({
  settings,
  update,
  customModes,
  reloadAllData,
  setReloadAllData,
  go,
}: SettingsPageProps & {
  customModes: SyncMode[];
  reloadAllData: boolean;
  setReloadAllData: (on: boolean) => void;
  go: (screen: SettingsScreen) => void;
}) {
  const extras = settings.syncAdditionalData ?? true;
  return (
    <div className="space-y-5">
      <SettingBox name="When to sync" icon={Clock} tone="sky">
        <SettingLine wide title="Sync by itself" hint="While AmazeCC is open. It only fetches what is due.">
          <SelectField
            aria-label="Sync by itself"
            value={(settings.autoSyncInterval as string) || "off"}
            onChange={(v) => update({ autoSyncInterval: v })}
            options={[
              { value: "off", label: "Off, only when I tap Sync" },
              { value: "15m", label: "Every 15 minutes" },
              { value: "30m", label: "Every 30 minutes" },
              { value: "1h", label: "Every hour" },
            ]}
            searchable={false}
            className="sm:!w-full"
          />
        </SettingLine>
        <SettingLink
          title="Sync mode"
          hint="How much one sync fetches. You can make your own."
          icon={Sliders}
          tone="amber"
          value={resolveMode(settings.defaultSyncMode || "quarterly", customModes)?.label ?? "Full sync"}
          onClick={() => go("sync-modes")}
        />
        <SettingSwitch
          title="Data saver"
          hint="No faculty photos, and the faculty list loads only when you open it."
          checked={settings.lowDataMode ?? false}
          onChange={(on) => update({ lowDataMode: on })}
        />
        <SettingSwitch
          title="Fetch everything each time"
          hint="Past semesters too. Slow, so use it only if something looks wrong."
          checked={reloadAllData}
          onChange={setReloadAllData}
        />
      </SettingBox>

      <SettingBox name="What to sync" icon={Layers} tone="emerald" note="Fewer things make a sync faster.">
        <SettingSwitch
          title="Profile and hostel"
          hint="Your contact details and room."
          checked={settings.syncProfileData ?? true}
          onChange={(on) => update({ syncProfileData: on })}
        />
        <SettingSwitch
          title="Extra records"
          hint="Turns the three below on or off together."
          checked={extras}
          onChange={(on) =>
            update({
              syncAdditionalData: on,
              syncExcRegistration: on,
              syncMinorHonour: on,
              syncCourseCompletion: on,
            })
          }
        />
        {extras
          ? EXTRAS.map((x) => (
              <SettingSwitch
                key={x.key}
                title={x.title}
                hint={x.hint}
                checked={settings[x.key] ?? true}
                onChange={(on) => update({ [x.key]: on })}
              />
            ))
          : null}
      </SettingBox>

      <SyncLogCard />
    </div>
  );
}

export function SyncModesPage({
  settings,
  update,
  customModes,
  setCustomModes,
  onRun,
}: SettingsPageProps & {
  customModes: SyncMode[];
  setCustomModes: (modes: SyncMode[]) => void;
  onRun?: (id: string) => void;
}) {
  const current = settings.defaultSyncMode || "quarterly";
  return (
    <div className="space-y-5">
      <SettingBox name="Your sync mode" icon={Star} tone="amber">
        <SettingLine wide title="Used by the Sync button" hint="The starred mode below is the same choice.">
          <SelectField
            aria-label="Sync mode"
            value={current}
            onChange={(v) => update({ defaultSyncMode: v })}
            options={listModes(customModes).map((m) => ({
              value: m.id,
              label: m.builtIn ? m.label : `${m.label} (yours)`,
            }))}
            className="sm:!w-full"
          />
        </SettingLine>
      </SettingBox>
      <SettingBox name="All modes" icon={Sliders} tone="sky">
        <div className="p-4">
          <SyncModeEditorContent
            onChanged={setCustomModes}
            defaultId={current}
            onSetDefault={(id) => update({ defaultSyncMode: id })}
            onRun={onRun}
          />
        </div>
      </SettingBox>
      <SettingBox name="How often things change" icon={RefreshCcw} tone="emerald">
        <div className="p-4">
          <SyncCadenceGuide />
        </div>
      </SettingBox>
    </div>
  );
}
