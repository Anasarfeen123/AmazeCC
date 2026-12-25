"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Hash, Palette, Smartphone } from "lucide-react";
import { useTheme } from "next-themes";
import { getAssetPath } from "@/lib/utils";
import type { Settings } from "@/store/settingsAtoms";
import { useIsMobile } from "../../shared";
import PwaInstallCard from "../../shared/PwaInstallCard";
import { SegmentedControl, SelectField } from "../../shared/primitives";
import { effectiveCellDensity } from "../../timetable/useTimetableViewMode";
import { SettingBox, SettingLine, SettingSwitch } from "./SettingBox";
import type { SettingsPageProps } from "./types";

const ICONS = [
  { id: "default", label: "Default", src: "/logo.png" },
  { id: "fire", label: "Fire", src: "/images/icons/fire.png" },
] as const;

export default function AppearanceSettings({
  settings,
  update,
  decimalValues,
  setDecimalValues,
}: SettingsPageProps & { decimalValues: boolean; setDecimalValues: (on: boolean) => void }) {
  const isMobile = useIsMobile();
  const { theme, setTheme } = useTheme();
  const [appIcon, setAppIcon] = useState("default");
  useEffect(() => setAppIcon(localStorage.getItem("app-icon") || "default"), []);

  const pickTheme = (next: string) => {
    if (theme === next) return;
    if (document.startViewTransition && !settings.reduceMotion) document.startViewTransition(() => setTheme(next));
    else setTheme(next);
  };

  const pickIcon = (icon: string) => {
    setAppIcon(icon);
    localStorage.setItem("app-icon", icon);
    window.dispatchEvent(new Event("app-icon-changed"));
  };

  return (
    <div className="space-y-5">
      <SettingBox name="Look and feel" icon={Palette} tone="amber">
        <SettingLine wide title="Theme" hint="Night is pitch black, the easiest on your eyes in the dark.">
          <SegmentedControl
            grow
            value={theme === "night" || theme === "dark" ? theme : "light"}
            onChange={pickTheme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "night", label: "Night" },
            ]}
          />
        </SettingLine>
        <SettingLine wide title="Display size" hint="How big text and buttons are.">
          <SegmentedControl
            grow
            value={settings.uiSize ?? "default"}
            onChange={(v) => update({ uiSize: v as Settings["uiSize"] })}
            options={[
              { value: "compact", label: "Small" },
              { value: "default", label: "Normal" },
              { value: "large", label: "Large" },
            ]}
          />
        </SettingLine>
        <SettingSwitch
          title="Reduce animations"
          hint="Pages and cards change without sliding or bouncing."
          checked={settings.reduceMotion === true}
          onChange={(on) => update({ reduceMotion: on })}
        />
        <SettingSwitch
          title="Sounds"
          hint="A small sound when you finish a task or flip a switch."
          checked={settings.soundEnabled ?? true}
          onChange={(on) => update({ soundEnabled: on })}
        />
      </SettingBox>

      <SettingBox name="Numbers and dates" icon={Hash} tone="sky">
        <SettingSwitch
          title="One decimal place"
          hint="Show 82.5% instead of 82.47%."
          checked={decimalValues}
          onChange={setDecimalValues}
        />
        <SettingLine wide title="Class times" hint="How an afternoon class is written.">
          <SegmentedControl
            grow
            value={settings.clock24 ? "24" : "12"}
            onChange={(v) => update({ clock24: v === "24" })}
            options={[
              { value: "12", label: "2:00", title: "12-hour time" },
              { value: "24", label: "14:00", title: "24-hour time" },
            ]}
          />
        </SettingLine>
        <SettingLine wide title="Week starts on" hint="For the week on Home and the calendar.">
          <SegmentedControl
            grow
            value={settings.weekStartsSunday ? "sun" : "mon"}
            onChange={(v) => update({ weekStartsSunday: v === "sun" })}
            options={[
              { value: "mon", label: "Monday" },
              { value: "sun", label: "Sunday" },
            ]}
          />
        </SettingLine>
      </SettingBox>

      <SettingBox name="Timetable" icon={CalendarDays} tone="emerald">
        <SettingLine wide title="Grid layout" hint="Auto picks the one that fits your screen.">
          <SelectField
            aria-label="Grid layout"
            className="sm:!w-full"
            value={(settings.timetableViewMode as string) || "auto"}
            onChange={(v) => update({ timetableViewMode: v as Settings["timetableViewMode"] })}
            options={[
              { value: "auto", label: "Auto" },
              { value: "vertical", label: "Days across the top" },
              { value: "horizontal", label: "Days down the side" },
            ]}
          />
        </SettingLine>
        <SettingLine wide title="Grid cells" hint="Slot only fits the whole week on a phone.">
          <SelectField
            aria-label="Grid cells"
            className="sm:!w-full"
            value={effectiveCellDensity(settings.timetableCellDensity, settings.timetableDensityTouched, isMobile)}
            // The stamp makes this pick beat the phone's default from now on.
            onChange={(v) => update({ timetableCellDensity: v as "full" | "compact", timetableDensityTouched: true })}
            options={[
              { value: "full", label: "Slot and course code" },
              { value: "compact", label: "Slot only" },
            ]}
          />
        </SettingLine>
      </SettingBox>

      <SettingBox name="App icon" icon={Smartphone} tone="violet" note="The logo at the top of the app.">
        <div className="flex gap-3 p-4">
          {ICONS.map((icon) => (
            <button
              key={icon.id}
              type="button"
              aria-pressed={appIcon === icon.id}
              onClick={() => pickIcon(icon.id)}
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-[12px] border-2 border-border-ink p-3 brutal-press ${
                appIcon === icon.id
                  ? "bg-secondary text-secondary-foreground shadow-brutal-sm"
                  : "bg-surface text-text-primary"
              }`}
            >
              <img
                src={getAssetPath(icon.src)}
                alt=""
                loading="lazy"
                className="h-12 w-12 rounded-[10px] object-cover"
              />
              <span className="text-sm font-bold">{icon.label}</span>
            </button>
          ))}
        </div>
      </SettingBox>

      <PwaInstallCard />
    </div>
  );
}
