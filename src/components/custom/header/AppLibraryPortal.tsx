"use client";

/**
 * The phone's "More" sheet: every page first, in four even grids, then a short
 * list of quick settings. Pages come from the module registry
 * (`src/lib/navigation/registry.tsx`), so they stay in sync with the sidebar
 * and the command palette.
 */

import { moduleTone, TONE_ICON_TILE, type ToneName } from "@/lib/uiTokens";
import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import SelectField from "../shared/primitives/SelectField";
import { DEFAULT_SEMESTER_ID } from "@/store";
import { formatSemesterName } from "@/lib/formatSemesterName";
import {
  Bug,
  Building2,
  CalendarRange,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Home,
  type LucideIcon,
  Moon,
  MoonStar,
  Palette,
  PanelBottom,
  SlidersHorizontal,
  Sun,
  User,
  Wrench,
} from "lucide-react";
import { useSetAtom } from "jotai";
import { feedbackModalCategoryAtom, isFeedbackModalOpenAtom } from "@/store/uiAtoms";
import { BrandSheet as AppLibrary } from "../shared/primitives/BrandSheet";
import { acquireBodyScrollLock } from "@/lib/bodyScrollLock";
import { useOverlayBack } from "@/lib/overlayStack";
import config from "../../../../config.json";
import { shownPins, useShownFeatures } from "@/lib/featureSwitches";
import {
  activateEntry,
  getModuleRegistry,
  quickPinTabs,
  type ModuleEntry,
  type NavContext,
} from "@/lib/navigation/registry";

const groupOrder = ["Study", "Campus", "Tools", "Account"] as const;

const GROUP_FALLBACK: Record<string, ToneName> = {
  Study: "ochre",
  Campus: "apricot",
  Tools: "sea",
  Account: "neutral",
};

/** Hostel pages sit among the Campus tiles, so their names must stand alone. */
const TILE_LABEL: Record<string, string> = {
  "hostel-overview": "Hostel Hub",
  "hostel-counselling": "Room Counselling",
};

const TILE_GRID = "grid grid-cols-4 gap-y-2 min-[360px]:gap-x-1 sm:grid-cols-6";
const SECTION_TITLE = "px-1 font-title text-base font-extrabold text-text-heading";

const GROUP_STYLE: Record<string, { icon: LucideIcon; tone: string }> = {
  Study: { icon: GraduationCap, tone: "amber" },
  Campus: { icon: Building2, tone: "red" },
  Tools: { icon: Wrench, tone: "emerald" },
  Account: { icon: User, tone: "sky" },
  "Quick settings": { icon: SlidersHorizontal, tone: "apricot" },
};

/** One category: a box with a solid colour title bar (owner, 2026-12-25). */
function GroupBox({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  const { icon: Icon, tone } = GROUP_STYLE[name];
  return (
    <section
      aria-label={name}
      className="overflow-hidden rounded-[16px] border-2 border-border-ink bg-surface shadow-brutal-sm"
    >
      <div
        className={`flex min-h-11 items-center gap-2.5 border-b-2 !border-border-ink px-3 tone-fill ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-5 w-5 shrink-0" strokeWidth={2.4} aria-hidden />
        <h3 className="font-title text-lg font-extrabold leading-none">{name}</h3>
        {note ? <span className="ml-auto text-xs font-bold">{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

/** Icon tile and name at the start of a quick settings row. */
function RowLabel({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: ReactNode }) {
  return (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border-2 dark:border !border-border-ink ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="text-sm font-semibold text-text-heading">{children}</span>
    </>
  );
}

const AppLibraryPortal = memo(
  ({
    open,
    onClose,
    settings,
    setSettings,
    selectTab,
    setActiveAttendanceSubTab,
    setActiveToolsSubTab,
    setActiveSubTab,
    setHostelActiveSubTab,
    setActiveMoreSubTab,
    setActiveProfileSubTab,
    handleLogOutRequest,
    handleReloadRequest,
    isHosteller,
    residentialStatus,
    theme,
    handleThemeChange,
    openCommandPalette,
    tabIcons,
    togglePin,
    here,
  }: any) => {
    void setSettings;
    void openCommandPalette;
    void tabIcons;

    const [librarySearchQuery, setLibrarySearchQuery] = useState("");
    const [pendingSemester, setPendingSemester] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
      setMounted(true);
    }, []);

    useEffect(() => {
      if (!open) {
        setLibrarySearchQuery("");
        return;
      }
      return acquireBodyScrollLock();
    }, [open]);

    useOverlayBack("app-library", open, onClose);
    const setFeedbackOpen = useSetAtom(isFeedbackModalOpenAtom);
    const setFeedbackCategory = useSetAtom(feedbackModalCategoryAtom);
    // Close this sheet first, so the report's screenshot shows the page.
    const reportProblem = () => {
      onClose();
      setFeedbackCategory("bug");
      window.setTimeout(() => setFeedbackOpen(true), 350);
    };

    const shownFeatures = useShownFeatures();
    const ctx = useMemo<NavContext>(
      () => ({
        selectTab,
        setActiveSubTab,
        setActiveAttendanceSubTab,
        setActiveToolsSubTab,
        setHostelActiveSubTab,
        setActiveMoreSubTab,
        setActiveProfileSubTab,
        handleLogOutRequest,
        isHosteller,
        residentialStatus,
        shownFeatures,
      }),
      [
        selectTab,
        setActiveSubTab,
        setActiveAttendanceSubTab,
        setActiveToolsSubTab,
        setHostelActiveSubTab,
        setActiveMoreSubTab,
        setActiveProfileSubTab,
        handleLogOutRequest,
        isHosteller,
        residentialStatus,
        shownFeatures,
      ],
    );

    const registry = useMemo(() => getModuleRegistry(ctx), [ctx]);

    const runEntry = (entry: ModuleEntry) => {
      if (entry.target.kind === "panel") return;
      activateEntry(entry, ctx);
      onClose();
    };

    // One flat list per group: a section (Academics, Hostel) is replaced by its
    // pages, so every group is a single even grid.
    const groups = useMemo(() => {
      const pagesOf = (e: ModuleEntry) => {
        if (e.target.kind !== "panel") return [e];
        const section = e.target.panel === "academics" ? "Academics" : "Hostel";
        return registry.filter((x) => x.searchGroup === section && x.surfaces.appLibrarySearch);
      };
      return groupOrder
        .map((name) => ({
          name,
          items: registry.filter((e) => e.surfaces.appLibraryPrimary && e.group === name).flatMap(pagesOf),
        }))
        .filter((g) => g.items.length > 0);
    }, [registry]);

    // The tile for the page you are on. A page without a tile marks its section.
    const currentId = useMemo(() => {
      const shown = new Set(groups.flatMap((g) => g.items.map((e) => e.id)));
      return [here?.child, here?.row].find((id) => id && shown.has(id)) ?? null;
    }, [groups, here]);

    const query = librarySearchQuery.trim().toLowerCase();
    // Search also finds pages with no tile of their own (OD hours, circulars,
    // grade predictor), like the search on wide screens.
    const results = useMemo(() => {
      if (!query) return [];
      return registry.filter((e) => {
        if (e.target.kind === "panel") return false;
        const opensPage = e.target.kind === "tab" || e.target.kind === "tabSub";
        if (!e.surfaces.appLibrarySearch && !(e.surfaces.commandPalette && opensPage)) return false;
        return [e.label, TILE_LABEL[e.id] ?? "", ...(e.keywords ?? [])].some((t) => t.toLowerCase().includes(query));
      });
    }, [query, registry]);

    // Launcher tile (phone home-screen style): colour icon + short label.
    // Colours come from MODULE_TONE so a page looks the same everywhere.
    const renderTile = (item: ModuleEntry) => {
      const Icon = item.icon || Home;
      const label = TILE_LABEL[item.id] ?? item.label;
      const tone = moduleTone(item.pinId ?? item.id, GROUP_FALLBACK[item.group] ?? "teal");
      const external = item.target.kind === "external";
      const current = item.id === currentId;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => runEntry(item)}
          aria-current={current ? "page" : undefined}
          aria-label={external ? `${label} (opens in a new tab)` : label}
          className={`group/tile flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-[14px] border-2 pb-1.5 pt-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 ${
            current ? "!border-border-ink bg-highlight" : "border-transparent"
          }`}
        >
          <span
            className={`relative flex h-14 w-14 items-center justify-center rounded-[16px] border-2 dark:border !border-border-ink transition-transform duration-150 motion-safe:group-hover/tile:-translate-y-0.5 motion-safe:group-active/tile:translate-y-0.5 ${tone}`}
          >
            <Icon className="h-6 w-6 stroke-[2.2]" aria-hidden />
            {external ? (
              <ExternalLink
                className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-2 border-border-ink bg-surface p-0.5 text-text-muted"
                aria-hidden
              />
            ) : null}
          </span>
          <span
            className={`line-clamp-3 w-full text-xs leading-tight ${
              current ? "font-bold text-highlight-foreground" : "font-semibold text-text-heading"
            }`}
          >
            {label}
          </span>
        </button>
      );
    };

    const pinned: string[] = shownPins(settings?.pinnedNavTabs ?? [], shownFeatures);

    if (!mounted) return null;

    return createPortal(
      <AppLibrary
        open={open}
        onClose={onClose}
        // One height, so results stay above the phone keyboard while you search.
        className="modules-sheet h-[86dvh]"
        title="More"
        showBack={false}
        searchQuery={librarySearchQuery}
        onSearchChange={setLibrarySearchQuery}
        searchPlaceholder="Search pages"
      >
        {query ? (
          results.length === 0 ? (
            <div className="rounded-[14px] border-2 border-border-ink bg-surface px-4 py-6 text-center" role="status">
              <p className="break-words text-base font-bold text-text-heading">
                No page called “{librarySearchQuery.trim()}”
              </p>
              <p className="mt-1 text-sm text-text-muted">Try a shorter word, like “exam” or “mess”.</p>
              <button
                type="button"
                onClick={() => setLibrarySearchQuery("")}
                className="brutal-press mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-[10px] border-2 border-border-ink bg-surface px-4 text-sm font-bold text-text-primary shadow-brutal-sm"
              >
                Show all pages
              </button>
            </div>
          ) : (
            <section aria-label="Search results" className="space-y-2">
              <h3 className={SECTION_TITLE} role="status">
                {results.length} {results.length === 1 ? "page" : "pages"} found
              </h3>
              <div className={TILE_GRID}>{results.map(renderTile)}</div>
            </section>
          )
        ) : (
          <>
            {groups.map((group) => (
              <GroupBox key={group.name} name={group.name} note={`${group.items.length} pages`}>
                <div className={`${TILE_GRID} px-1 py-2 min-[360px]:px-2`}>{group.items.map(renderTile)}</div>
              </GroupBox>
            ))}

            {/* Pages first (owner, 2026-12-25): these used to push them half a
                screen down. */}
            <GroupBox name="Quick settings">
              <div className="divide-y-2 divide-border-muted px-3">
                <div>
                  <div className="flex min-h-14 items-center gap-3 py-2">
                    <RowLabel icon={CalendarRange} tone="amber">
                      Semester
                    </RowLabel>
                    <SelectField
                      value={settings.currSemesterID || DEFAULT_SEMESTER_ID}
                      // Switching reloads everything, so ask first (critique #26).
                      onChange={(val) => {
                        if (val !== (settings.currSemesterID || "")) setPendingSemester(val);
                      }}
                      options={[...config.semesterIDs].reverse().map((semId: string) => ({
                        value: semId,
                        label: formatSemesterName(semId),
                      }))}
                      searchable={false}
                      role="group"
                      aria-label="Current semester"
                      size="md"
                      className="ml-auto w-[11.5rem] sm:w-[11.5rem]"
                      triggerClassName="[&>button:first-child]:h-11 [&>button:first-child_span]:font-bold"
                    />
                  </div>
                  {pendingSemester ? (
                    <div
                      role="alertdialog"
                      aria-label="Switch semester"
                      className="mb-3 rounded-[12px] border-2 border-border-ink bg-highlight p-3 text-highlight-foreground"
                    >
                      <p className="text-sm font-bold">
                        Switch to {formatSemesterName(pendingSemester)}? This reloads your data.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = pendingSemester;
                            setPendingSemester(null);
                            handleReloadRequest(next);
                          }}
                          className="inline-flex min-h-10 items-center rounded-[8px] border-2 border-obsidian bg-teal px-4 font-mono text-xs font-bold uppercase tracking-[0.06em] text-cream cursor-pointer"
                        >
                          Switch
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingSemester(null)}
                          className="inline-flex min-h-10 items-center rounded-[8px] border-2 border-obsidian bg-cream px-4 font-mono text-xs font-bold uppercase tracking-[0.06em] text-obsidian cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="flex min-h-14 items-center gap-3 py-2">
                  <RowLabel icon={Palette} tone="violet">
                    Theme
                  </RowLabel>
                  <div
                    role="group"
                    aria-label="Theme"
                    className="ml-auto grid w-[11.5rem] shrink-0 grid-cols-3 gap-0.5 rounded-[10px] border-2 border-border-ink bg-surface p-0.5"
                  >
                    {(["light", "dark", "night"] as const).map((t) => {
                      const Icon = t === "light" ? Sun : t === "dark" ? Moon : MoonStar;
                      const name = `${t[0].toUpperCase()}${t.slice(1)}`;
                      const on = theme === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={(e) => handleThemeChange(t, e)}
                          aria-pressed={on}
                          aria-label={`${name} theme`}
                          className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[7px] border-2 text-xs font-bold leading-none transition-colors ${
                            on
                              ? "border-border-ink bg-secondary text-secondary-foreground"
                              : "border-transparent text-text-muted hover:text-text-primary"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden />
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <details className="group/pins">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
                    <RowLabel icon={PanelBottom} tone="emerald">
                      Bottom bar shortcuts
                    </RowLabel>
                    <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-bold text-text-muted">
                      {pinned.length} of 4
                      <ChevronRight className="h-4 w-4 transition-transform group-open/pins:rotate-90" aria-hidden />
                    </span>
                  </summary>
                  <div className="flex flex-wrap gap-1.5 pb-3">
                    {shownPins(quickPinTabs, shownFeatures).map((tab) => {
                      const isPinned = pinned.includes(tab.id);
                      const atLimit = !isPinned && pinned.length >= 4;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          disabled={atLimit}
                          onClick={() => togglePin(tab.id)}
                          aria-pressed={isPinned}
                          className={`inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-[10px] border-2 font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer select-none ${
                            isPinned
                              ? "bg-secondary border-border-ink text-secondary-foreground shadow-brutal-sm"
                              : atLimit
                                ? "bg-surface-secondary border-border-muted text-text-disabled cursor-not-allowed"
                                : "bg-surface border-border-ink text-text-primary hover:bg-surface-secondary"
                          }`}
                        >
                          {isPinned ? "✓ " : "+ "}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </details>

                <button
                  type="button"
                  onClick={reportProblem}
                  className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left"
                >
                  <RowLabel icon={Bug} tone="red">
                    Report a problem
                  </RowLabel>
                  <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-text-muted" aria-hidden />
                </button>
              </div>
            </GroupBox>
          </>
        )}
      </AppLibrary>,
      document.body,
    );
  },
);

AppLibraryPortal.displayName = "AppLibraryPortal";
export default AppLibraryPortal;
