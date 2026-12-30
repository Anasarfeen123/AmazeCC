"use client";

import { noteOpenedFrom, type OpenedFrom } from "@/lib/posthogEvents";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Bus,
  Calendar,
  CalendarCheck,
  CarTaxiFront,
  Coffee,
  Compass,
  DoorOpen,
  GraduationCap,
  Home,
  Info,
  Layers,
  LayoutGrid,
  LogOut,
  Rss,
  Sparkles,
  User,
  UserSearch,
  Wrench,
} from "lucide-react";
import { navigateToFFCSPlanner } from "@/lib/ffcsNavigation";
import type { SwitchedFeature } from "@/lib/latestFeatureSwitches";

export type SubtabKey = "academics" | "tools" | "hostel" | "attendance" | "profile" | "more" | "transport";

export type NavTarget =
  | { kind: "tab"; tab: string }
  | { kind: "tabSub"; tab: string; subtabKey: SubtabKey; subtab: string }
  | { kind: "external"; onSelect: () => void }
  | { kind: "action"; onSelect: (ctx: NavContext) => void };

export type NavContext = {
  selectTab: (tab: string) => void;
  setActiveSubTab?: (v: string) => void;
  setActiveAttendanceSubTab?: (v: string) => void;
  setActiveToolsSubTab?: (v: string) => void;
  setHostelActiveSubTab?: (v: string) => void;
  setActiveProfileSubTab?: (v: string) => void;
  setActiveMoreSubTab?: (v: string) => void;
  setActiveDayscholarSubTab?: (v: string) => void;
  handleLogOutRequest?: () => void;
  setIsFeedbackOpen?: (v: boolean) => void;
  setGradesDisplayIsOpen?: (v: boolean) => void;
  isHosteller?: boolean | null;
  residentialStatus?: string | null;
  /** Switched features that are on (`useShownFeatures`); the rest are left out. */
  shownFeatures?: readonly SwitchedFeature[];
  [key: string]: any;
};

export type ModuleEntry = {
  id: string;
  label: string;
  description?: string;
  keywords?: string[];
  icon: LucideIcon;
  group: string;
  searchGroup?: string;
  paletteCategory?: string;
  paletteIcon?: string;
  target: NavTarget;
  surfaces: {
    appLibrarySearch?: boolean;
    commandPalette?: boolean;
  };
  /** Shared/common availability across the menu and search. Defaults to true. */
  enabled?: boolean;
  /** Hidden unless this feature is switched on (`featureSwitches.ts`). */
  feature?: SwitchedFeature;
  /** In the menu only while this is switched on; search always finds it. */
  menuFeature?: SwitchedFeature;
  visibleWhen?: (ctx: NavContext) => boolean;
  pinnable?: boolean;
  pinId?: string;
  pinLabel?: string;
  /** Short name for the mobile bottom rail — one destination, one name. */
  railLabel?: string;
  isExpandable?: boolean;
};

const hostelVisible = (ctx: NavContext) => ctx.isHosteller === true || ctx.residentialStatus === "hosteller";
/** Bus pages are for day scholars: hidden for hostellers (user). The
 *  student's own residency setting wins; otherwise the VTOP flag decides. */
const transportVisible = (ctx: NavContext) =>
  ctx.residentialStatus ? ctx.residentialStatus !== "hosteller" : ctx.isHosteller !== true;

export const moduleRegistry: ModuleEntry[] = [
  // --- Study / main ---
  {
    id: "home",
    label: "Home",
    icon: Home,
    group: "Study",
    paletteCategory: "Navigation",
    paletteIcon: "🏠",
    target: { kind: "tab", tab: "home" },
    surfaces: { commandPalette: true },
    pinnable: true,
    pinLabel: "Home",
    railLabel: "Home",
  },
  {
    id: "calendar",
    // One name for one place (critique #22): the bottom bar, the page and
    // Modules all say "Calendar" (was Calendar / Super Calendar / Timetable
    // Calendar).
    label: "Calendar",
    description: "Academic calendar & timetable events",
    icon: Calendar,
    group: "Study",
    searchGroup: "Study",
    paletteCategory: "Attendance",
    paletteIcon: "📅",
    target: { kind: "tab", tab: "calendar" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinId: "attendance",
    pinLabel: "Calendar",
    railLabel: "Calendar",
    keywords: ["calendar", "timetable", "attendance", "timetable calendar", "super calendar"],
  },
  {
    // The skip predictor was only reachable from the Tools hub (critique #23).
    id: "tools-attendance-predictor",
    label: "Skip plan",
    description: "How many classes you can skip or must attend",
    icon: CalendarCheck,
    group: "Study",
    searchGroup: "Study",
    paletteCategory: "Attendance",
    paletteIcon: "📊",
    target: { kind: "tabSub", tab: "tools", subtabKey: "tools", subtab: "attendance-predictor" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
    keywords: ["skip predictor", "attendance", "predictor", "bunk", "skip", "75"],
  },
  {
    id: "academics",
    label: "Academics",
    description: "My courses, marks, curriculum & grades",
    icon: GraduationCap,
    group: "Study",
    searchGroup: "Study",
    paletteCategory: "Navigation",
    paletteIcon: "📚",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "courses-simplified" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinId: "academics",
    pinLabel: "Academics",
    railLabel: "Academics",
    isExpandable: true,
  },
  {
    id: "academics-courses",
    label: "Courses & Marks",
    // Same place as the "academics" pin, so the sidebar lists it once.
    pinId: "academics",
    description: "Course marks & assessments overview",
    icon: Sparkles,
    group: "Academics",
    searchGroup: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "📊",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "courses-simplified" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
    keywords: ["academics overview", "course dashboard", "my courses", "marks"],
  },
  {
    id: "academics-schedule",
    label: "Exam Schedule",
    description: "CAT, FAT & lab exam timetables & venues",
    icon: Calendar,
    group: "Academics",
    searchGroup: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "📅",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "schedule" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
  },
  {
    id: "academics-grades",
    // Search only: opens Past semesters in Courses & Marks.
    label: "Past semesters",
    description: "Every semester's marks, grades and CGPA",
    keywords: ["grade history", "grades", "cgpa", "gpa"],
    icon: GraduationCap,
    group: "Academics",
    searchGroup: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "🎓",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "grades" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
  },
  {
    id: "academics-curriculum",
    label: "Curriculum",
    description: "Course curriculum & structure",
    icon: BookOpen,
    group: "Academics",
    searchGroup: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "📜",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "curriculum" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
  },

  // Campus
  {
    id: "transport",
    visibleWhen: transportVisible,
    label: "Transport",
    description: "Bus routes, stops & placements",
    icon: Bus,
    group: "Campus",
    searchGroup: "Campus",
    paletteCategory: "Navigation",
    paletteIcon: "🚏",
    target: { kind: "tab", tab: "transport" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinLabel: "Transport",
    keywords: ["bus", "bus finder", "bus routes", "transport registration", "vehicle placements"],
    railLabel: "Transport",
  },
  {
    id: "clubs",
    feature: "clubs",
    label: "Club Hub",
    description: "Discover student clubs & chapters",
    icon: LayoutGrid,
    group: "Campus",
    searchGroup: "Campus",
    paletteCategory: "Campus",
    paletteIcon: "🏛️",
    target: { kind: "tab", tab: "clubs" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinLabel: "Club Hub",
    railLabel: "Clubs",
  },
  {
    id: "community",
    label: "Announcements",
    description: "Announcements from clubs & chapters",
    icon: Rss,
    group: "Campus",
    searchGroup: "Campus",
    paletteCategory: "Campus",
    paletteIcon: "📣",
    target: { kind: "tab", tab: "community" },
    surfaces: {
      appLibrarySearch: false,
      commandPalette: false,
    },
    pinnable: true,
    pinLabel: "Announcements",
    railLabel: "News",
    keywords: ["community feed"],
  },
  {
    id: "free-class",
    label: "Free Classroom",
    description: "Find an empty classroom or lab",
    icon: DoorOpen,
    group: "Campus",
    searchGroup: "Campus",
    paletteCategory: "Campus",
    paletteIcon: "🏫",
    target: { kind: "tab", tab: "free-class" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinLabel: "Free Classroom",
    railLabel: "Free Class",
    keywords: ["free classroom", "search free classrooms"],
  },
  {
    id: "faculty-schedule",
    label: "Faculty",
    description: "Your faculty's classes, where they are now, and anyone's contact",
    icon: UserSearch,
    group: "Campus",
    searchGroup: "Campus",
    paletteCategory: "Campus",
    paletteIcon: "📅",
    target: { kind: "tab", tab: "faculty-schedule" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinLabel: "Faculty",
    railLabel: "Faculty",
    // Faculty Explorer was merged into this page (owner).
    keywords: ["find faculty schedule", "faculty explorer", "search faculty directory", "faculty contact email"],
  },
  // Hostel
  {
    id: "hostel-mess",
    label: "Mess Menu",
    description: "Mess menu, feedback & details",
    icon: Coffee,
    group: "Hostel",
    searchGroup: "Hostel",
    paletteCategory: "Hostel",
    paletteIcon: "🍽️",
    target: { kind: "tabSub", tab: "hostel", subtabKey: "hostel", subtab: "mess" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
    pinnable: true,
    pinId: "hostel",
    pinLabel: "Mess Menu",
    railLabel: "Mess",
    visibleWhen: hostelVisible,
  },
  {
    id: "hostel-laundry",
    label: "Laundry",
    description: "Laundry service status",
    icon: Wrench,
    group: "Hostel",
    searchGroup: "Hostel",
    paletteCategory: "Hostel",
    paletteIcon: "👕",
    target: { kind: "tabSub", tab: "hostel", subtabKey: "hostel", subtab: "laundry" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
    visibleWhen: hostelVisible,
  },

  // Tools
  {
    id: "ffcs",
    // Wanted for a few weeks a semester: switched on around registration.
    menuFeature: "ffcsMenu",
    label: "FFCS Planner",
    description: "Plan and compare schedules",
    icon: Compass,
    group: "Tools",
    searchGroup: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "🗓️",
    target: { kind: "external", onSelect: () => navigateToFFCSPlanner() },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
  },
  {
    id: "tools",
    label: "Tools",
    description: "Question bank, faculty, social & more",
    icon: Layers,
    group: "Tools",
    searchGroup: "Tools",
    paletteCategory: "Navigation",
    paletteIcon: "🛠️",
    target: { kind: "tabSub", tab: "tools", subtabKey: "tools", subtab: "overview" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    isExpandable: true,
    pinnable: true,
    pinId: "tools",
    pinLabel: "Tools",
    keywords: ["tools hub", "utilities"],
    railLabel: "Tools",
  },
  {
    id: "tools-overview",
    label: "Tools Hub",
    description: "Overview of tools & utilities",
    icon: Layers,
    group: "Tools",
    searchGroup: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "🧰",
    target: { kind: "tabSub", tab: "tools", subtabKey: "tools", subtab: "overview" },
    surfaces: { appLibrarySearch: false, commandPalette: false },
  },
  {
    id: "tools-cabshare",
    feature: "cabshare",
    label: "Cab Share",
    description: "Find & share cab rides",
    icon: CarTaxiFront,
    group: "Tools",
    searchGroup: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "🚕",
    target: { kind: "tabSub", tab: "tools", subtabKey: "tools", subtab: "cabshare" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
    pinnable: true,
    pinId: "cabshare",
    pinLabel: "Cab Share",
    railLabel: "Cabs",
  },
  {
    id: "cabshare",
    feature: "cabshare",
    label: "Cab Share",
    description: "Find & share cab rides",
    icon: CarTaxiFront,
    group: "Campus",
    paletteCategory: "Navigation",
    paletteIcon: "🚕",
    target: { kind: "tab", tab: "cabshare" },
    surfaces: { commandPalette: false },
    pinnable: true,
    pinId: "cabshare",
    pinLabel: "Cab Share",
  },
  {
    id: "tools-marks-predictor",
    label: "Grade Predictor",
    description: "Simulate test marks, weightage lost & FAT targets",
    icon: Sparkles,
    group: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "📊",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "marks-predictor" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
  },
  {
    id: "tool-od-hours",
    label: "OD Hours",
    description: "View on-duty hours breakdown",
    icon: CalendarCheck,
    group: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "⏰",
    target: { kind: "tab", tab: "od" },
    surfaces: { appLibrarySearch: true, commandPalette: true },
  },
  {
    id: "attendance-circulars",
    label: "Circulars",
    description: "Circulars related to attendance",
    icon: Calendar,
    group: "Attendance",
    paletteCategory: "Attendance",
    paletteIcon: "📢",
    target: { kind: "tab", tab: "circulars" },
    surfaces: { commandPalette: true },
    keywords: ["academic circulars", "attendance circulars"],
  },
  {
    id: "acad-circulars",
    label: "Academic Circulars",
    description: "View academic circulars & notices",
    icon: Calendar,
    group: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "📢",
    target: { kind: "tab", tab: "circulars" },
    surfaces: { commandPalette: false },
  },
  {
    id: "acad-timetable",
    label: "Timetable & Schedule",
    description: "Exam schedule & timetable",
    icon: Calendar,
    group: "Academics",
    paletteCategory: "Academics",
    paletteIcon: "🗓️",
    target: { kind: "tabSub", tab: "academics", subtabKey: "academics", subtab: "course-dashboard" },
    surfaces: { commandPalette: false },
  },
  {
    id: "ds-bus-finder",
    label: "Bus Finder",
    description: "Find your bus route & stops",
    icon: Bus,
    group: "Transport",
    paletteCategory: "Transport",
    paletteIcon: "🚍",
    target: { kind: "tab", tab: "transport" },
    surfaces: { commandPalette: false },
  },
  {
    id: "ds-transport-reg",
    visibleWhen: transportVisible,
    label: "Transport Registration",
    description: "Register for transport services",
    icon: Bus,
    group: "Transport",
    paletteCategory: "Transport",
    paletteIcon: "🚏",
    target: { kind: "tab", tab: "transport" },
    surfaces: { commandPalette: false },
  },
  {
    id: "tr-bus-routes",
    visibleWhen: transportVisible,
    label: "Bus Routes",
    description: "Browse all bus routes, stops & contacts",
    icon: Bus,
    group: "Transport",
    paletteCategory: "Transport",
    paletteIcon: "🚌",
    target: { kind: "tab", tab: "transport" },
    surfaces: { commandPalette: false },
  },
  {
    id: "tr-placements",
    visibleWhen: transportVisible,
    label: "Vehicle Placements",
    description: "5 PM & 6 PM vehicle placement info",
    icon: Bus,
    group: "Transport",
    paletteCategory: "Transport",
    paletteIcon: "🚍",
    target: { kind: "tab", tab: "transport" },
    surfaces: { commandPalette: false },
  },
  {
    id: "help-feedback",
    label: "Send Feedback",
    description: "Share thoughts, report bugs, or request features",
    icon: Info,
    group: "Help & Feedback",
    paletteCategory: "Help & Feedback",
    paletteIcon: "💬",
    target: { kind: "action", onSelect: (ctx) => ctx.setIsFeedbackOpen?.(true) },
    surfaces: { commandPalette: false },
  },
  {
    id: "help-bug",
    label: "Report a Bug",
    description: "Report an issue, broken button, or glitch",
    icon: Info,
    group: "Help & Feedback",
    paletteCategory: "Help & Feedback",
    paletteIcon: "🐞",
    target: { kind: "action", onSelect: (ctx) => ctx.setIsFeedbackOpen?.(true) },
    surfaces: { commandPalette: false },
  },
  {
    id: "tool-grades-modal",
    label: "Grade details",
    description: "Open detailed grade breakdown",
    icon: GraduationCap,
    group: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "📊",
    target: { kind: "action", onSelect: (ctx) => ctx.setGradesDisplayIsOpen?.(true) },
    surfaces: { commandPalette: true },
  },
  {
    id: "tool-feedback-status",
    label: "Feedback Status",
    description: "Check course feedback submission status",
    icon: Info,
    group: "Tools",
    paletteCategory: "Tools",
    paletteIcon: "💬",
    target: { kind: "tab", tab: "profile" },
    surfaces: { commandPalette: false },
  },

  // Account
  {
    id: "profile",
    label: "Settings & Profile",
    description: "View your profile and personal info",
    icon: User,
    group: "Account",
    searchGroup: "Account",
    paletteCategory: "Navigation",
    paletteIcon: "👤",
    target: { kind: "tabSub", tab: "profile", subtabKey: "profile", subtab: "settings" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
    pinnable: true,
    pinLabel: "Profile",
    railLabel: "Profile",
  },
  {
    id: "about",
    label: "About us",
    description: "The team, our products, what's new and helpful links",
    keywords: ["about", "team", "products", "resources", "changelog", "links"],
    icon: Info,
    group: "Account",
    searchGroup: "Account",
    paletteCategory: "Account",
    paletteIcon: "ℹ️",
    target: { kind: "tab", tab: "about" },
    surfaces: {
      appLibrarySearch: true,
      commandPalette: true,
    },
  },
  {
    id: "feedback",
    label: "Feedback & bugs",
    description: "Open dedicated PostHog support page with DOM session replay and ticket history",
    icon: Info,
    group: "Help & Feedback",
    paletteCategory: "Help & Feedback",
    paletteIcon: "⚡",
    target: { kind: "tab", tab: "feedback" },
    surfaces: { commandPalette: true },
    keywords: ["report a bug", "send feedback", "feedback status", "tickets"],
  },
  {
    id: "logout",
    label: "Logout",
    icon: LogOut,
    group: "Account",
    searchGroup: "Account",
    target: { kind: "action", onSelect: (ctx) => ctx.handleLogOutRequest?.() },
    surfaces: { appLibrarySearch: true },
  },
];

/**
 * Pin labels are read from the registry, never retyped at a call site. A pin id
 * is either an entry's `pinId` or its `id`; two ids have no registry entry of
 * their own (a credential deep-link and the local search action).
 */
const PIN_LABEL_FALLBACKS: Record<string, string> = { credentials: "Credentials", search: "Search" };
const RAIL_LABEL_FALLBACKS: Record<string, string> = {
  credentials: "Login",
  home: "Home",
  search: "Search",
  modules: "More",
};

function entryForPin(pinId: string): ModuleEntry | undefined {
  return moduleRegistry.find((e) => (e.pinId ?? e.id) === pinId);
}

export function getPinLabel(pinId: string): string {
  const entry = entryForPin(pinId);
  return entry?.pinLabel ?? entry?.label ?? PIN_LABEL_FALLBACKS[pinId] ?? pinId;
}

/** The short, one-word-where-possible name used under a bottom-rail icon. */
export function getRailLabel(pinId: string): string {
  const entry = entryForPin(pinId);
  return entry?.railLabel ?? entry?.pinLabel ?? entry?.label ?? RAIL_LABEL_FALLBACKS[pinId] ?? pinId;
}

/**
 * What can be pinned to the phone bottom bar (Settings and the Modules
 * sheet both read this). Screens people open often and that work today.
 * Not offered (2026-11-20): Announcements (hidden), Event/Club Hub (the
 * server has no routes yet), More (a hub), Profile and Credentials
 * (settings, not shortcuts). Each id must exist in NavigationTabs tabIcons.
 */
export const quickPinTabs = [
  { id: "attendance", label: "Timetable" },
  { id: "academics", label: "Academics" },
  { id: "free-class", label: "Free Classroom" },
  { id: "hostel", label: "Mess Menu" },
  { id: "transport", label: "Bus Routes" },
  { id: "faculty-schedule", label: "Faculty Schedule" },
  { id: "tools", label: "Tools" },
  { id: "cabshare", label: "Cab Share" },
];

const switchedOn = (e: ModuleEntry, ctx: NavContext) => !e.feature || Boolean(ctx.shownFeatures?.includes(e.feature));

export function getModuleRegistry(ctx: NavContext = {} as NavContext): ModuleEntry[] {
  return moduleRegistry.filter(
    (e) => e.enabled !== false && switchedOn(e, ctx) && (!e.visibleWhen || e.visibleWhen(ctx)),
  );
}

export type MenuGroup = { id: "attendance" | "academics" | "campus" | "account"; label: string; items: ModuleEntry[] };

/**
 * The menu, the same on phones (the More sheet) and laptops (the sidebar).
 * Kept short on purpose (students, December 2026: "like a pilot cockpit").
 * Removed 2026-12-28 (owner): Tasks, Question Bank, Student Report, Paper
 * Scanner, Event Hub, Libraries, Payments, Find Classmates, Social, and the hostel
 * overview, leave and counselling pages. See `removedPages.ts` for old links.
 */
const MENU: { id: MenuGroup["id"]; label: string; items: string[] }[] = [
  { id: "attendance", label: "Attendance", items: ["calendar", "tools-attendance-predictor", "tool-od-hours"] },
  {
    id: "academics",
    label: "Academics",
    items: ["academics-courses", "academics-schedule", "tools-marks-predictor"],
  },
  {
    id: "campus",
    label: "Campus",
    items: [
      "hostel-mess",
      "hostel-laundry",
      "transport",
      "free-class",
      "faculty-schedule",
      "ffcs",
      "clubs",
      "tools-cabshare",
    ],
  },
  { id: "account", label: "Account", items: ["profile", "about"] },
];

export function getMenu(ctx: NavContext = {} as NavContext): MenuGroup[] {
  const entries = new Map(getModuleRegistry(ctx).map((e) => [e.id, e]));
  return MENU.map((group) => ({
    ...group,
    items: group.items
      .map((id) => entries.get(id))
      .filter((e): e is ModuleEntry => Boolean(e))
      .filter((e) => !e.menuFeature || Boolean(ctx.shownFeatures?.includes(e.menuFeature))),
  }));
}

/** `from`: the menu it was opened from, counted with the page view. */
export function activateEntry(entry: ModuleEntry, ctx: NavContext, from?: OpenedFrom) {
  if (from) noteOpenedFrom(from);
  const t = entry.target;
  switch (t.kind) {
    case "tab":
      ctx.selectTab(t.tab);
      return;
    case "tabSub":
      ctx.selectTab(t.tab);
      if (t.subtabKey === "academics") ctx.setActiveSubTab?.(t.subtab);
      else if (t.subtabKey === "tools") ctx.setActiveToolsSubTab?.(t.subtab);
      else if (t.subtabKey === "hostel") ctx.setHostelActiveSubTab?.(t.subtab);
      else if (t.subtabKey === "attendance") ctx.setActiveAttendanceSubTab?.(t.subtab);
      else if (t.subtabKey === "profile") ctx.setActiveProfileSubTab?.(t.subtab);
      else if (t.subtabKey === "more") ctx.setActiveMoreSubTab?.(t.subtab);
      else if (t.subtabKey === "transport") ctx.setActiveDayscholarSubTab?.(t.subtab);
      return;
    case "external":
      t.onSelect();
      return;
    case "action":
      t.onSelect(ctx);
      return;
  }
}

export function getPinId(entry: ModuleEntry): string | null {
  if (!entry.pinnable) return null;
  return entry.pinId ?? entry.id;
}

export function getRegistryPaletteCommands(ctx: NavContext) {
  // Palette should list all registered navigable commands; visibility can be
  // handled by the command/action itself if needed.
  return moduleRegistry
    .filter((e) => e.surfaces.commandPalette && switchedOn(e, ctx))
    .map((e) => ({
      id: `registry-${e.id}`,
      label: e.label,
      description: e.description || `Open ${e.label}`,
      icon: e.paletteIcon || "•",
      category: e.paletteCategory || e.group || "Navigation",
      onSelect: () => activateEntry(e, ctx, "search"),
    }));
}
