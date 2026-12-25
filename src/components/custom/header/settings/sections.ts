/**
 * Settings: the section list, drill-down titles and small helpers, split out
 * of ProfilePage.tsx (2026-11-20) so the page file holds only the screen.
 * ProfilePage re-exports SECTIONS / SectionId / SectionConfig for older
 * imports.
 */
import { formatSemesterName } from "@/lib/formatSemesterName";
import {
  Bell,
  CircleHelp,
  GraduationCap,
  House,
  Info,
  KeyRound,
  Palette,
  RefreshCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type SectionId =
  | "profile"
  | "credentials"
  | "privacy"
  | "preferences"
  | "home"
  | "notifications"
  | "academic"
  | "sync"
  | "sync-modes"
  | "advanced"
  | "about";

export type SettingsGroup = "You" | "The app" | "Study and data" | "Help";

export interface SectionConfig {
  id: SectionId;
  /** Hub box the row is listed in. Absent: not on the hub. */
  group?: SettingsGroup;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  /** Key of `TONE_ICON_TILE`. */
  tone: string;
}

export const GROUPS: { name: SettingsGroup; icon: LucideIcon; tone: string }[] = [
  { name: "You", icon: UserRound, tone: "sky" },
  { name: "The app", icon: Smartphone, tone: "amber" },
  { name: "Study and data", icon: GraduationCap, tone: "emerald" },
  { name: "Help", icon: CircleHelp, tone: "violet" },
];

/** The settings screens: the hub, one per section, and the pages inside a section. */
export type SettingsScreen = "hub" | SectionId | "storage" | "servers";

/**
 * Screens inside a section rather than sections of their own, so the hub does
 * not list them. `settingsNav.ts` says which section each one goes back to.
 */
export const DRILLDOWNS: Record<Exclude<SettingsScreen, "hub" | SectionId>, { label: string; subtitle: string }> = {
  storage: { label: "Data on this device", subtitle: "Everything AmazeCC has saved in this browser" },
  servers: { label: "Servers", subtitle: "Which AmazeCC server is tried first" },
};

export const SECTIONS: SectionConfig[] = [
  {
    id: "profile",
    group: "You",
    label: "Your profile",
    subtitle: "Your ID card, contact details, proctor and records",
    icon: UserRound,
    tone: "sky",
  },
  {
    id: "credentials",
    group: "You",
    label: "VTOP login",
    subtitle: "Your VTOP, Moodle and library logins",
    icon: KeyRound,
    tone: "amber",
  },
  {
    id: "privacy",
    group: "You",
    label: "Privacy & security",
    subtitle: "Hide your CGPA, lock the app, private sign-in",
    icon: ShieldCheck,
    tone: "emerald",
  },
  {
    id: "preferences",
    group: "The app",
    label: "Appearance",
    subtitle: "Theme, size, animations and how times look",
    icon: Palette,
    tone: "amber",
  },
  {
    id: "home",
    group: "The app",
    label: "Home & bottom bar",
    subtitle: "First page, cards on Home and your pins",
    icon: House,
    tone: "rose",
  },
  {
    id: "notifications",
    group: "The app",
    label: "Notifications",
    subtitle: "Reminders, morning summary, quiet hours",
    icon: Bell,
    tone: "violet",
  },
  {
    id: "academic",
    group: "Study and data",
    label: "Semester & campus",
    subtitle: "Semester, attendance goal, hostel and focus timer",
    icon: GraduationCap,
    tone: "sky",
  },
  {
    id: "sync",
    group: "Study and data",
    label: "Sync",
    subtitle: "When and what to fetch from VTOP, data saver",
    icon: RefreshCcw,
    tone: "emerald",
  },
  {
    id: "sync-modes",
    label: "Sync modes",
    subtitle: "How much one sync fetches",
    icon: Sliders,
    tone: "amber",
  },
  {
    id: "advanced",
    group: "Study and data",
    label: "Advanced",
    subtitle: "Storage, backup, servers and starting over",
    icon: Wrench,
    tone: "zinc",
  },
  {
    id: "about",
    group: "Help",
    label: "About & help",
    subtitle: "How it works, what's new, feedback and the team",
    icon: Info,
    tone: "violet",
  },
];

/** Single settings the search box finds, with other words people may type. */
export const SETTING_INDEX: { label: string; at: SettingsScreen; words?: string }[] = [
  { label: "Theme", at: "preferences", words: "dark light night mode colour" },
  { label: "Display size", at: "preferences", words: "text font big small zoom" },
  { label: "Reduce animations", at: "preferences", words: "motion" },
  { label: "Sounds", at: "preferences", words: "audio mute" },
  { label: "One decimal place", at: "preferences", words: "number percent" },
  { label: "Class times", at: "preferences", words: "12 24 hour clock format" },
  { label: "Week starts on", at: "preferences", words: "monday sunday calendar" },
  { label: "Timetable grid", at: "preferences", words: "layout cells density" },
  { label: "App icon", at: "preferences", words: "logo install" },
  { label: "Start on", at: "home", words: "first page open launch" },
  { label: "Cards on Home", at: "home", words: "hide remove exam shortcuts mess cgpa" },
  { label: "Class rows", at: "home", words: "compact detailed" },
  { label: "Tasks on Home", at: "home" },
  { label: "Bottom bar", at: "home", words: "pins shortcuts navigation swipe more" },
  { label: "Class reminders", at: "notifications", words: "alert early minutes" },
  { label: "Exam reminders", at: "notifications", words: "alert" },
  { label: "Send a test notification", at: "notifications" },
  { label: "Quiet hours", at: "notifications", words: "night silent sound" },
  { label: "Privacy mode", at: "privacy", words: "hide cgpa cover gpa" },
  { label: "App lock", at: "privacy", words: "fingerprint face pin security" },
  { label: "Private sign-in", at: "privacy", words: "password security" },
  { label: "Show my VTOP photo", at: "privacy", words: "picture image" },
  { label: "Semester", at: "academic", words: "term" },
  { label: "Academic calendar", at: "academic", words: "holidays" },
  { label: "Attendance goal", at: "academic", words: "target 75 bunk skip" },
  { label: "Hostel or day scholar", at: "academic", words: "bus transport mess" },
  { label: "Focus timer", at: "academic", words: "pomodoro break" },
  { label: "Sync by itself", at: "sync", words: "background automatic refresh" },
  { label: "Sync mode", at: "sync-modes", words: "quick full custom" },
  { label: "Data saver", at: "sync", words: "mobile low photos" },
  { label: "Sync log", at: "sync", words: "history" },
  { label: "Space used", at: "advanced", words: "storage memory" },
  { label: "Backup and restore", at: "advanced", words: "export import file" },
  { label: "Servers", at: "servers", words: "api host unicc" },
  { label: "Reset settings", at: "advanced", words: "default" },
  { label: "Download my data again", at: "advanced", words: "reload fix wrong missing" },
  { label: "Clear everything", at: "advanced", words: "delete cache" },
  { label: "Moodle and library logins", at: "credentials", words: "lms koha password" },
  { label: "Forget my logins", at: "credentials", words: "sign out log out" },
  { label: "Check for updates", at: "about", words: "version changelog new" },
  { label: "How AmazeCC works", at: "about", words: "server api safe data website" },
  { label: "Report a bug", at: "about", words: "feedback help idea" },
];

export interface SettingsHit {
  label: string;
  at: SettingsScreen;
  /** The page it is on. */
  page: string;
}

/** Sections and single settings matching every typed word. */
export function searchSettings(query: string): SettingsHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const nameOf = (at: SettingsScreen) =>
    SECTIONS.find((s) => s.id === at)?.label ?? DRILLDOWNS[at as keyof typeof DRILLDOWNS]?.label ?? "";
  const has = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  return [
    ...SECTIONS.filter((s) => s.group && has(s.label)).map((s) => ({ label: s.label, at: s.id, page: s.subtitle })),
    ...SETTING_INDEX.filter((s) => has(`${s.label} ${s.words ?? ""}`)).map((s) => ({
      label: s.label,
      at: s.at,
      page: `In ${nameOf(s.at)}`,
    })),
  ];
}

/**
 * `"ALL0225-26"` -> `"FALLSEM 25-26"`.
 *
 * The semester picker and the Academic row on the settings hub both need
 * this, and they must not be allowed to disagree about what "FALLSEM" means.
 * The id carries the term in its last two digits and the year in the middle, so
 * a raw id is not a label a human can read at a glance.
 */
export function semesterLabel(id?: string): string {
  // "Winter 26-27": the full year did not fit beside the row on phones.
  return id ? formatSemesterName(id).replace(/ 20(\d\d-)/, " $1") : "—";
}
