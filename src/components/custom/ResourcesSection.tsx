"use client";
import {
  Activity,
  BookOpen,
  CalendarHeart,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Heart,
  History,
  Instagram,
  LifeBuoy,
  Link2,
  type LucideIcon,
  MessageSquarePlus,
  MessagesSquare,
  Plus,
  ShieldCheck,
  Trophy,
  Users,
  Workflow,
} from "lucide-react";
import quickLinks from "../../data/quickLinks.json";
import { useDashboardNavigator } from "./dashboard/DashboardNavigator";
import type { AboutSubpage } from "./header/AboutBody";
import ContributorList from "./header/ContributorList";
import { SettingBox, SettingLink } from "./header/settings/SettingBox";
import CategoryBox from "./shared/primitives/CategoryBox";
import { FOCUS_RING_INSET } from "@/lib/uiTokens";

const VIT_ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  vtop: { icon: GraduationCap, tone: "sky" },
  lms: { icon: BookOpen, tone: "emerald" },
  site: { icon: Globe, tone: "violet" },
  help: { icon: LifeBuoy, tone: "red" },
  events: { icon: CalendarHeart, tone: "amber" },
};

/** Opened one at a time, so the page stays short. Every answer matches the privacy policy. */
const QUESTIONS: { q: string; a: string }[] = [
  {
    q: "Is this an official VIT app?",
    a: "No. Students make AmazeCC, and VIT doesn't run or check it. VTOP is always the final word on your records.",
  },
  {
    q: "Why does my data look old?",
    a: "AmazeCC shows what it fetched at your last sync. Tap Sync to update it. If something is still wrong, open Settings, then Advanced, and choose Download my data again.",
  },
  {
    q: "Where is my data kept?",
    a: "Your marks, attendance, timetable, tasks and saved logins are kept in this browser, on your device.",
  },
  {
    q: "Is my password safe?",
    a: "It is saved encrypted on this device. Our server uses it to sign in to VTOP for you and never saves it. Remove it any time in Settings, under VTOP login.",
  },
  {
    q: "What do you count about me?",
    a: "Which features get used, without your name, register number, marks or attendance.",
  },
];

/** Every box under the About card. Shared by the About page and Settings → About. */
export default function ResourcesSection({ setActiveSubpage }: { setActiveSubpage: (page: AboutSubpage) => void }) {
  const { setActiveTab } = useDashboardNavigator();

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <SettingBox name="Help and feedback" icon={LifeBuoy} tone="red">
          <SettingLink
            title="How AmazeCC works"
            hint="The website, our servers and VTOP, step by step."
            icon={Workflow}
            tone="sky"
            onClick={() => setActiveSubpage("howItWorks")}
          />
          <SettingLink
            title="Report a bug or share an idea"
            hint="Send it here and see our reply."
            icon={MessageSquarePlus}
            tone="red"
            onClick={() => setActiveTab("feedback")}
          />
          <SettingLink
            title="What's new"
            hint="Every change, newest first."
            icon={History}
            tone="amber"
            onClick={() => setActiveSubpage("changelog")}
          />
          <SettingLink
            title="Is something down?"
            hint="Checks our servers, VTOP and your internet."
            icon={Activity}
            tone="emerald"
            href="/status"
          />
        </SettingBox>

        <SettingBox name="Questions and privacy" icon={ShieldCheck} tone="emerald">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group">
              <summary
                className={`flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 text-base font-bold text-text-heading transition-colors hover:bg-surface-secondary [&::-webkit-details-marker]:hidden ${FOCUS_RING_INSET}`}
              >
                <span className="min-w-0 flex-1">{q}</span>
                <Plus
                  className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  strokeWidth={2.5}
                  aria-hidden
                />
              </summary>
              <p className="px-4 pb-4 text-sm leading-relaxed text-text-primary">{a}</p>
            </details>
          ))}
          <SettingLink title="Privacy policy" hint="The full version." icon={FileText} tone="emerald" href="/privacy" />
          <SettingLink
            title="Terms of service"
            hint="The rules for using AmazeCC."
            icon={FileText}
            tone="zinc"
            href="/terms"
          />
        </SettingBox>
      </div>
      <div className="space-y-5">
        <SettingBox name="VIT links" icon={Link2} tone="sky">
          {quickLinks.vitLinks.map((link) => (
            <SettingLink
              key={link.link}
              title={link.title}
              hint={link.desc}
              href={link.link}
              {...VIT_ICONS[link.icon]}
            />
          ))}
        </SettingBox>

        <SettingBox name="Community" icon={MessagesSquare} tone="violet">
          <SettingLink
            title="WhatsApp community"
            hint="News, updates and help from other students."
            icon={MessagesSquare}
            tone="emerald"
            href={quickLinks.whatsapp}
          />
          <SettingLink
            title="Instagram"
            hint="@amazecc"
            icon={Instagram}
            tone="rose"
            href="https://instagram.com/amazecc"
          />
          <SettingLink
            title="GitHub"
            hint="Read the code or help build it."
            icon={Github}
            tone="zinc"
            href="https://github.com/AmazeContinuityProjects/AmazeCC/"
          />
        </SettingBox>
      </div>

      <div className="lg:col-span-2">
        <CategoryBox name="Made by students" icon={Heart} tone="amber">
          <ContributorList limit={5} bare />
          <div className="divide-y divide-border-muted border-t border-border-muted">
            <SettingLink
              title="Everyone who helped"
              hint="All contributors and the committees."
              icon={Users}
              tone="indigo"
              onClick={() => setActiveSubpage("team")}
            />
            <SettingLink
              title="Hall of Fame"
              hint="The open-source projects AmazeCC builds on."
              icon={Trophy}
              tone="amber"
              onClick={() => setActiveSubpage("hallOfFame")}
            />
          </div>
        </CategoryBox>
      </div>
    </div>
  );
}
