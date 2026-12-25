"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Keyboard, LogOut, RefreshCcw, Search, X, Zap } from "lucide-react";
import { LAST_SYNC_EVENT, readLastSyncAt } from "@/lib/sync-engine/sync-session";
import { formatSyncAge } from "@/lib/syncTimes";
import { privacyCategories, setPrivacyMode } from "@/lib/privacyMode";
import { useNow } from "@/lib/useNow";
import type { Settings } from "@/store/settingsAtoms";
import { FIELD_INPUT } from "@/lib/uiTokens";
import CategoryBox from "../../shared/primitives/CategoryBox";
import { EmptyPanel } from "../../shared/primitives";
import ProfilePicture from "./ProfilePicture";
import { ACTION_BUTTON, SettingBox, SettingLine, SettingLink, SettingSwitch } from "./SettingBox";
import { GROUPS, searchSettings, SECTIONS, type SectionId, type SettingsScreen } from "./sections";
import ThemePicker from "./ThemePicker";
import type { SettingsPageProps } from "./types";

/** The Settings front page: who you are, search, then one colour box per group. */
export default function SettingsHub({
  name,
  regNumber,
  photo,
  isLoggedIn,
  isDemo,
  values,
  settings,
  update,
  go,
  onSync,
  onShortcuts,
  onSignOut,
}: SettingsPageProps & {
  name: string;
  regNumber: string;
  photo?: string;
  isLoggedIn: boolean;
  isDemo: boolean;
  /** What each section is set to now, shown on its row. */
  values: Partial<Record<SectionId, string>>;
  go: (screen: SettingsScreen) => void;
  onSync?: () => void;
  onShortcuts?: () => void;
  onSignOut: () => void;
}) {
  const [query, setQuery] = useState("");
  const hits = useMemo(() => searchSettings(query), [query]);
  const now = useNow();
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    const read = () => setLast(readLastSyncAt());
    read();
    window.addEventListener(LAST_SYNC_EVENT, read);
    return () => window.removeEventListener(LAST_SYNC_EVENT, read);
  }, []);

  return (
    <div className="space-y-5">
      <section
        aria-label="Your account"
        className="flex flex-wrap items-center gap-3.5 rounded-[16px] border-2 border-border-ink bg-secondary p-4 text-secondary-foreground shadow-brutal-md"
      >
        <button
          type="button"
          onClick={() => go("profile")}
          className="flex min-w-0 flex-1 basis-56 cursor-pointer items-center gap-3.5 text-left"
        >
          <ProfilePicture name={name} photo={photo} />
          <span className="min-w-0">
            <span className="block break-words font-title text-xl font-extrabold leading-tight">{name}</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold">{regNumber || "Not signed in"}</span>
            <span className="mt-0.5 block text-sm">
              {isDemo ? "Demo data" : last ? `Synced ${formatSyncAge(last, now.getTime())}` : "Not synced yet"}
            </span>
          </span>
        </button>
        {isLoggedIn && !isDemo && onSync ? (
          <button
            type="button"
            onClick={onSync}
            className={`${ACTION_BUTTON} w-full bg-primary text-primary-foreground sm:w-auto`}
          >
            <RefreshCcw className="h-4 w-4" aria-hidden />
            Sync now
          </button>
        ) : null}
      </section>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
          aria-hidden
        />
        <input
          type="search"
          aria-label="Search settings"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search settings"
          className={`${FIELD_INPUT} !pl-10 !pr-12 [&::-webkit-search-cancel-button]:hidden`}
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-text-muted hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {query.trim() ? (
        hits.length > 0 ? (
          <div className="divide-y divide-border-muted overflow-hidden rounded-[16px] border-2 border-border-ink bg-surface shadow-brutal-sm">
            {hits.map((hit) => (
              <SettingLink
                key={`${hit.at}-${hit.label}`}
                title={hit.label}
                hint={hit.page}
                onClick={() => go(hit.at)}
              />
            ))}
          </div>
        ) : (
          <EmptyPanel
            icon={<Search className="h-7 w-7" />}
            title="No settings match"
            description={`Nothing matches "${query}". Try a different word.`}
          />
        )
      ) : (
        <>
          <SettingBox name="Quick settings" icon={Zap} tone="red">
            <SettingLine wide title="Theme" hint="Night is pitch black.">
              <ThemePicker reduceMotion={settings.reduceMotion} />
            </SettingLine>
            <div className="divide-y divide-border-muted md:grid md:grid-cols-2 md:divide-x md:divide-y-0">
              <SettingSwitch
                title="Hide my CGPA"
                hint="Covers it on Home, the sidebar and your profile."
                checked={privacyCategories(settings).length > 0}
                onChange={(on) => update(setPrivacyMode(settings as Settings, on))}
              />
              <SettingSwitch
                title="Data saver"
                hint="Skips faculty photos to use less data."
                checked={settings.lowDataMode ?? false}
                onChange={(on) => update({ lowDataMode: on })}
              />
            </div>
          </SettingBox>
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            {GROUPS.map((group) => (
              <CategoryBox key={group.name} name={group.name} icon={group.icon} tone={group.tone} as="h2">
                <div className="divide-y divide-border-muted">
                  {SECTIONS.filter((s) => s.group === group.name).map((s) => (
                    <SettingLink
                      key={s.id}
                      title={s.label}
                      hint={s.subtitle}
                      icon={s.icon}
                      tone={s.tone}
                      value={values[s.id]}
                      onClick={() => go(s.id)}
                    />
                  ))}
                  {group.name === "Help" ? (
                    <SettingLink
                      title="Is something down?"
                      hint="Checks our servers, VTOP and your internet"
                      icon={Activity}
                      tone="emerald"
                      href="/status"
                    />
                  ) : null}
                  {group.name === "Help" && onShortcuts ? (
                    <SettingLink
                      title="Keyboard shortcuts"
                      hint="Move around faster on a computer"
                      icon={Keyboard}
                      tone="zinc"
                      onClick={onShortcuts}
                    />
                  ) : null}
                </div>
              </CategoryBox>
            ))}
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className={`${ACTION_BUTTON} w-full bg-danger-surface text-danger-foreground`}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </>
      )}
    </div>
  );
}
