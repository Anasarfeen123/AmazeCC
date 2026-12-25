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
  BedDouble,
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

const GROUP_FALLBACK: Record<string, ToneName> = {
  Study: "ochre",
  Campus: "apricot",
  Hostel: "apricot",
  Tools: "sea",
  Account: "neutral",
};

/** Names that must make sense on their own in a cell. */
const TILE_LABEL: Record<string, string> = {
  "hostel-overview": "Hostel Hub",
  "hostel-counselling": "Room Counselling",
};

const GROUP_STYLE: Record<string, { icon: LucideIcon; tone: string }> = {
  Study: { icon: GraduationCap, tone: "amber" },
  Campus: { icon: Building2, tone: "red" },
  Hostel: { icon: BedDouble, tone: "apricot" },
  Tools: { icon: Wrench, tone: "emerald" },
  Account: { icon: User, tone: "blue" },
  "Quick settings": { icon: SlidersHorizontal, tone: "indigo" },
};

const BOX = "overflow-hidden rounded-[16px] border-2 !border-border-ink bg-surface shadow-brutal-sm";

/** One category: a box with a solid colour title bar (owner, 2026-12-25). */
function GroupBox({ name, children }: { name: string; children: ReactNode }) {
  const { icon: Icon, tone } = GROUP_STYLE[name];
  return (
    <section aria-label={name} className={BOX}>
      <div
        className={`flex min-h-11 items-center gap-2.5 border-b-2 !border-border-ink px-3.5 tone-fill ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-5 w-5 shrink-0" strokeWidth={2.4} aria-hidden />
        <h3 className="font-title text-lg font-extrabold leading-none">{name}</h3>
      </div>
      {children}
    </section>
  );
}

/**
 * Cells three across, ruled by the gaps between them. The last row stretches to
 * fill the box, so there is never a hole: one page left over spans it, two
 * split it.
 */
function CellGrid({ items, cell }: { items: ModuleEntry[]; cell: (e: ModuleEntry, wide: boolean) => ReactNode }) {
  const over = items.length % 3;
  return (
    <div className="grid grid-cols-6 gap-0.5 bg-border-ink">
      {items.map((e, i) => {
        const wide = i >= items.length - over;
        return (
          <div key={e.id} className={`flex min-w-0 ${!wide ? "col-span-2" : over === 1 ? "col-span-6" : "col-span-3"}`}>
            {cell(e, wide)}
          </div>
        );
      })}
    </div>
  );
}

/** Icon tile and name at the start of a quick settings row. */
function RowLabel({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: ReactNode }) {
  return (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border-2 !border-border-ink tone-fill ${TONE_ICON_TILE[tone]}`}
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

    // A section (Academics, Hostel) is replaced by its pages. Academics is what
    // Study is about; Hostel gets a box of its own.
    const groups = useMemo(() => {
      const pages = (section: string) =>
        registry.filter((e) => e.searchGroup === section && e.surfaces.appLibrarySearch && e.target.kind !== "panel");
      const inGroup = (name: string) =>
        registry
          .filter((e) => e.surfaces.appLibraryPrimary && e.group === name)
          .flatMap((e) => (e.target.kind !== "panel" ? [e] : e.target.panel === "academics" ? pages("Academics") : []));
      return ["Study", "Campus", "Hostel", "Tools", "Account"]
        .map((name) => ({ name, items: name === "Hostel" ? pages("Hostel") : inGroup(name) }))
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

    // One page: a solid icon chip and its name. Colours come from MODULE_TONE,
    // so a page looks the same everywhere.
    const renderCell = (item: ModuleEntry, wide: boolean) => {
      const Icon = item.icon || Home;
      const label = TILE_LABEL[item.id] ?? item.label;
      const tone = moduleTone(item.pinId ?? item.id, GROUP_FALLBACK[item.group] ?? "teal");
      const external = item.target.kind === "external";
      const current = item.id === currentId;
      return (
        <button
          type="button"
          onClick={() => runEntry(item)}
          aria-current={current ? "page" : undefined}
          aria-label={external ? `${label} (opens in a new tab)` : label}
          className={`relative flex w-full min-w-0 cursor-pointer items-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 ${
            wide ? "min-h-16 gap-2.5 px-3 py-2 text-left" : "min-h-[92px] flex-col gap-2 px-1 pb-2 pt-3 text-center"
          } ${
            current
              ? "bg-highlight text-highlight-foreground"
              : "bg-surface text-text-heading hover:bg-surface-secondary active:bg-surface-secondary"
          }`}
        >
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border-2 !border-border-ink tone-fill ${tone}`}
          >
            <Icon className="h-[22px] w-[22px] stroke-[2.2]" aria-hidden />
          </span>
          <span className={`min-w-0 text-xs font-bold leading-tight ${wide ? "flex-1" : "w-full"}`}>{label}</span>
          {external ? <ExternalLink className="absolute right-1.5 top-1.5 h-3.5 w-3.5 opacity-70" aria-hidden /> : null}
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
            <section aria-label="Search results" className={BOX}>
              <h3
                className="border-b-2 border-border-ink bg-surface-secondary px-3.5 py-2.5 font-title text-base font-extrabold leading-none text-text-heading"
                role="status"
              >
                {results.length} {results.length === 1 ? "page" : "pages"} found
              </h3>
              <CellGrid items={results} cell={renderCell} />
            </section>
          )
        ) : (
          <>
            {groups.map((group) => (
              <GroupBox key={group.name} name={group.name}>
                <CellGrid items={group.items} cell={renderCell} />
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
