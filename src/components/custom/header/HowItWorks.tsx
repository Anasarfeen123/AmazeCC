"use client";

import type { ReactNode } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Boxes,
  CloudLightning,
  Code2,
  Component,
  Database,
  FileText,
  GitPullRequest,
  Github,
  GraduationCap,
  Handshake,
  LifeBuoy,
  type LucideIcon,
  MapPin,
  RefreshCcw,
  Server,
  ServerCog,
  Smartphone,
  TabletSmartphone,
} from "lucide-react";
import { TONE_ICON_TILE } from "@/lib/uiTokens";
import { PageShell } from "../shared/primitives";
import { SettingBox, SettingLink } from "./settings/SettingBox";

/*
 * Every statement here was checked against the code on 2026-12-25 (this repo,
 * amazecc-api and the privacy policy). If you change how data flows or which
 * servers the app uses, update this page and src/app/privacy/page.tsx together.
 */

const MAP: { icon: LucideIcon; tone: string; name: string; text: string }[] = [
  { icon: Smartphone, tone: "sky", name: "Your device", text: "Runs the app and keeps your data" },
  { icon: Server, tone: "emerald", name: "AmazeCC server", text: "Signs in for you and reads the pages" },
  { icon: GraduationCap, tone: "amber", name: "VTOP", text: "VIT's site, where the data comes from" },
];

const SYNC_STEPS: { title: string; text: string }[] = [
  {
    title: "You tap Sync",
    text: `The app sends your VTOP login to our server over a secure (HTTPS) connection.${
      process.env.NEXT_PUBLIC_PRIVATE_SIGNIN === "1"
        ? " With Private sign-in on, the password is locked first, so our server can't read it."
        : ""
    }`,
  },
  {
    title: "The server signs in to VTOP",
    text: "It fills in the login page and the captcha for you, the same way you would in a browser.",
  },
  {
    title: "It opens the pages you need",
    text: "Attendance, marks, timetable and so on. VTOP only gives web pages, so the server picks the numbers out of them.",
  },
  { title: "Your data comes back", text: "The app saves it on your device. That's why it opens without internet." },
  {
    title: "The app does the maths",
    text: "How many classes you can skip, your GPA prediction and your free hours are worked out on your device.",
  },
];

const PARTS: { icon: LucideIcon; tone: string; name: string; where: string; text: string }[] = [
  {
    icon: TabletSmartphone,
    tone: "sky",
    name: "The website",
    where: "amazecc.com",
    text: "The app you are using. After the first visit your browser keeps a copy, so it opens fast and works offline.",
  },
  {
    icon: Server,
    tone: "emerald",
    name: "The main server",
    where: "api.amazecc.com",
    text: "Our API. It talks to VTOP, Moodle, the Events portal and the library for you.",
  },
  {
    icon: ServerCog,
    tone: "violet",
    name: "The backup server",
    where: "backup.amazecc.com",
    text: "A second copy of the API, in another place. The app moves to it by itself if the main one fails.",
  },
  {
    icon: CloudLightning,
    tone: "blue",
    name: "The fast copy",
    where: "cache.amazecc.com",
    text: "Keeps things that are the same for everyone, like bus routes and class averages. It never gets your login.",
  },
  {
    icon: Database,
    tone: "zinc",
    name: "The database",
    where: "Only for shared features",
    text: "Friend Finder, uploaded question papers, club posts and class averages. Your marks and attendance are not saved in it.",
  },
];

const LIVES: { title: string; icon: LucideIcon; items: string[] }[] = [
  {
    title: "Stays on your device",
    icon: Smartphone,
    items: ["Attendance, marks, grades and timetable", "Tasks, notes and settings", "Your saved logins, encrypted"],
  },
  {
    title: "Passes through our server",
    icon: Server,
    items: ["Your VTOP login, when you sign in", "The VTOP pages it reads for you", "Neither is saved there"],
  },
  {
    title: "Kept on our server",
    icon: Database,
    items: [
      "What you choose to share, like your Friend Finder profile",
      "For class averages: class totals and which classes you are in, under a scrambled ID",
      "Reminder sign-ups and papers you upload",
    ],
  },
];

const FALLBACKS: { icon: LucideIcon; tone: string; title: string; text: string }[] = [
  { icon: ServerCog, tone: "violet", title: "Our server is down", text: "The app tries the backup server by itself." },
  {
    icon: Handshake,
    tone: "apricot",
    title: "Both servers are down",
    text: "The app asks if it may use UniCC, a separate student project. It never does that without asking, and never sends it your password.",
  },
  {
    icon: GraduationCap,
    tone: "amber",
    title: "VTOP is down",
    text: "Nobody can sync until VIT's site is back. Everything you already synced still opens.",
  },
  {
    icon: MapPin,
    tone: "sky",
    title: "You are offline",
    text: "The app opens with your last synced data. Sync again when you're back online.",
  },
];

function Tile({ icon: Icon, tone, large = false }: { icon: LucideIcon; tone: string; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center border-2 !border-border-ink tone-fill ${TONE_ICON_TILE[tone]} ${
        large ? "h-14 w-14 rounded-[12px]" : "h-10 w-10 rounded-[10px]"
      }`}
    >
      <Icon className={large ? "h-7 w-7" : "h-5 w-5"} strokeWidth={2.2} />
    </span>
  );
}

function Row({ icon, tone, title, children }: { icon: LucideIcon; tone: string; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 px-4 py-3.5">
      <Tile icon={icon} tone={tone} />
      <div className="min-w-0">
        <h3 className="!font-sans text-base font-bold leading-snug text-text-heading">{title}</h3>
        <div className="mt-0.5 text-sm leading-relaxed text-text-primary">{children}</div>
      </div>
    </div>
  );
}

/** About → How AmazeCC works: the website, the servers and VTOP, in plain words. */
export default function HowItWorks({ handleClose }: { handleClose: () => void }) {
  return (
    <PageShell
      eyebrow="About"
      title="How AmazeCC works"
      subtitle="The website, our servers and VTOP, from tap to timetable"
      onBack={handleClose}
      wrap
      selectable
    >
      <section
        aria-label="In short"
        className="overflow-hidden rounded-[18px] border-[3px] !border-border-ink bg-surface shadow-brutal-lg"
      >
        <p className="border-b-[3px] !border-border-ink bg-primary px-4 py-4 text-base leading-relaxed text-primary-foreground sm:px-6 sm:text-lg">
          VIT gives no direct way for apps to get your data. So AmazeCC signs in to VTOP for you, reads your pages and
          shows them in a clearer way.
        </p>
        <ol className="flex flex-col p-4 sm:flex-row sm:items-stretch sm:p-6">
          {MAP.map((stop, i) => (
            <li key={stop.name} className="flex flex-col sm:flex-1 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5 sm:flex-1 sm:flex-col sm:gap-2 sm:text-center">
                <Tile icon={stop.icon} tone={stop.tone} large />
                <div className="min-w-0">
                  <p className="text-base font-bold text-text-heading">{stop.name}</p>
                  <p className="text-sm leading-snug text-text-muted">{stop.text}</p>
                </div>
              </div>
              {i < MAP.length - 1 ? (
                <span aria-hidden className="flex w-14 justify-center py-1.5 text-text-heading sm:w-10 sm:py-0">
                  <ArrowDown className="h-6 w-6 sm:hidden" strokeWidth={2.5} />
                  <ArrowRight className="hidden h-7 w-7 sm:block" strokeWidth={2.5} />
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="border-t-2 border-border-muted px-4 py-3 text-sm text-text-muted sm:px-6">
          Your data comes back the same way.
        </p>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <SettingBox name="What a sync does" icon={RefreshCcw} tone="emerald">
            <ol className="space-y-4 p-4">
              {SYNC_STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border-2 !border-border-ink bg-highlight font-mono text-sm font-bold text-highlight-foreground"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="!font-sans text-base font-bold leading-snug text-text-heading">{step.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-text-primary">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </SettingBox>

          <SettingBox name="When something breaks" icon={LifeBuoy} tone="red">
            {FALLBACKS.map((f) => (
              <Row key={f.title} icon={f.icon} tone={f.tone} title={f.title}>
                {f.text}
              </Row>
            ))}
            <SettingLink
              title="See what's working now"
              hint="Checks our servers, VTOP and your internet."
              icon={Activity}
              tone="emerald"
              href="/status"
            />
          </SettingBox>
        </div>

        <div className="space-y-5">
          <SettingBox name="The parts" icon={Boxes} tone="sky">
            {PARTS.map((part) => (
              <Row key={part.name} icon={part.icon} tone={part.tone} title={part.name}>
                <span className="block break-words font-mono text-xs font-semibold text-text-muted">{part.where}</span>
                <span className="mt-1 block">{part.text}</span>
              </Row>
            ))}
          </SettingBox>

          <SettingBox name="Where your data lives" icon={MapPin} tone="violet">
            {LIVES.map(({ title, icon: Icon, items }) => (
              <div key={title} className="px-4 py-3.5">
                <h3 className="flex items-center gap-2 !font-sans text-base font-bold text-text-heading">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden />
                  {title}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-text-primary">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
            <SettingLink
              title="Privacy policy"
              hint="The full version, feature by feature."
              icon={FileText}
              tone="emerald"
              href="/privacy"
            />
          </SettingBox>
        </div>

        <div className="lg:col-span-2">
          <SettingBox
            name="For developers"
            icon={Code2}
            tone="indigo"
            note="All of it is open source. The website is Next.js and React, the API is Hono on Node.js with PostgreSQL."
          >
            <SettingLink
              title="Website code"
              hint="AmazeCC on GitHub."
              icon={Github}
              tone="zinc"
              href="https://github.com/AmazeContinuityProjects/AmazeCC"
            />
            <SettingLink
              title="API code"
              hint="amazecc-api on GitHub."
              icon={Server}
              tone="emerald"
              href="https://github.com/AmazeContinuityProjects/amazecc-api"
            />
            <SettingLink
              title="Design parts"
              hint="AmazeUI, the buttons and cards we share between apps."
              icon={Component}
              tone="violet"
              href="https://github.com/AmazeContinuityProjects/AmazeUI"
            />
            <SettingLink
              title="API guide"
              hint="docs.amazecc.com"
              icon={BookOpen}
              tone="sky"
              href="https://docs.amazecc.com"
            />
            <SettingLink
              title="Help build it"
              hint="Open issues you can pick up."
              icon={GitPullRequest}
              tone="amber"
              href="https://github.com/AmazeContinuityProjects/AmazeCC/issues"
            />
          </SettingBox>
        </div>
      </div>
    </PageShell>
  );
}
