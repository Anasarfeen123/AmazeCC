"use client";

import { useState } from "react";
import { Check, DoorOpen, LayoutList, PanelBottom, SquareStack } from "lucide-react";
import { shownPins, useShownFeatures } from "@/lib/featureSwitches";
import { HOME_CARDS, START_PAGES } from "@/lib/homeCards";
import { quickPinTabs } from "@/lib/navigation/registry";
import { SegmentedControl, SelectField } from "../../shared/primitives";
import { SettingBox, SettingLine, SettingSwitch } from "./SettingBox";
import type { SettingsPageProps } from "./types";

const MAX_PINS = 4;

export default function HomeSettings({ settings, update }: SettingsPageProps) {
  const shownFeatures = useShownFeatures();
  const pinned = shownPins(settings.pinnedNavTabs ?? [], shownFeatures);
  const [full, setFull] = useState(false);
  const hidden = settings.homeHidden ?? [];

  return (
    <div className="space-y-5">
      <SettingBox name="When you open the app" icon={DoorOpen} tone="amber">
        <SettingLine wide title="Start on" hint="The first page you see.">
          <SelectField
            aria-label="Start on"
            className="sm:!w-full"
            value={settings.startPage ?? "home"}
            onChange={(v) => update({ startPage: v })}
            options={START_PAGES}
            searchable={false}
          />
        </SettingLine>
      </SettingBox>

      <SettingBox name="Cards on Home" icon={SquareStack} tone="sky" note="Your classes always stay on Home.">
        {HOME_CARDS.map((card) => (
          <SettingSwitch
            key={card.id}
            title={card.label}
            hint={card.hint}
            checked={!hidden.includes(card.id)}
            onChange={(on) => update({ homeHidden: on ? hidden.filter((id) => id !== card.id) : [...hidden, card.id] })}
          />
        ))}
        <SettingSwitch
          title="CGPA"
          hint="A CGPA card on Home and in the sidebar."
          checked={settings.showGpa ?? false}
          onChange={(on) => update({ showGpa: on })}
        />
      </SettingBox>

      <SettingBox name="Classes on Home" icon={LayoutList} tone="emerald">
        <SettingLine wide title="Class rows" hint="Compact fits more classes, Detailed shows more about each.">
          <SegmentedControl
            grow
            value={settings.timetablePillStyle === "detailed" ? "detailed" : "compact"}
            onChange={(v) => update({ timetablePillStyle: v as "compact" | "detailed" })}
            options={[
              { value: "compact", label: "Compact" },
              { value: "detailed", label: "Detailed" },
            ]}
          />
        </SettingLine>
        <SettingLine wide title="Tasks" hint="Where homework and tests show up.">
          <SegmentedControl
            grow
            value={settings.tasksInlineOnHome !== false ? "inline" : "separate"}
            onChange={(v) => update({ tasksInlineOnHome: v === "inline" })}
            options={[
              { value: "inline", label: "On the class" },
              { value: "separate", label: "In a list" },
            ]}
          />
        </SettingLine>
      </SettingBox>

      <SettingBox
        name="Bottom bar"
        icon={PanelBottom}
        tone="violet"
        note={`Pick up to ${MAX_PINS} pages for the bar on phones. Home is always there.`}
      >
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2.5">
            {shownPins(quickPinTabs, shownFeatures).map((tab) => {
              const on = pinned.includes(tab.id);
              const blocked = !on && pinned.length >= MAX_PINS;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={on}
                  aria-disabled={blocked}
                  onClick={() => {
                    setFull(blocked);
                    if (blocked) return;
                    update({ pinnedNavTabs: on ? pinned.filter((id) => id !== tab.id) : [...pinned, tab.id] });
                  }}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-border-ink px-3 text-sm font-bold brutal-press aria-disabled:cursor-not-allowed ${
                    on
                      ? "bg-secondary text-secondary-foreground shadow-brutal-sm"
                      : blocked
                        ? "bg-surface-secondary text-text-muted"
                        : "bg-surface text-text-primary"
                  }`}
                >
                  {on ? <Check className="h-4 w-4" aria-hidden /> : null}
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p role="status" className="text-sm font-semibold text-text-primary empty:hidden">
            {full ? `You already have ${MAX_PINS}. Take one off first.` : ""}
          </p>
        </div>
        <SettingSwitch
          title="Swipe up for More"
          hint="Swipe up on the bottom bar to open every page."
          checked={settings.swipeUpModules !== false}
          onChange={(on) => update({ swipeUpModules: on })}
        />
      </SettingBox>
    </div>
  );
}
