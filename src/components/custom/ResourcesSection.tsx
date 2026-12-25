"use client";
import {
  Activity,
  BookOpen,
  CalendarHeart,
  ChartNoAxesColumn,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Heart,
  History,
  Instagram,
  LifeBuoy,
  Link2,
  LockKeyhole,
  type LucideIcon,
  MessageSquarePlus,
  MessagesSquare,
  Server,
  ShieldCheck,
  Smartphone,
  Trophy,
  Users,
} from "lucide-react";
import quickLinks from "../../data/quickLinks.json";
import { useDashboardNavigator } from "./dashboard/DashboardNavigator";
import ContributorList from "./header/ContributorList";
import { SettingBox, SettingLink } from "./header/settings/SettingBox";
import CategoryBox from "./shared/primitives/CategoryBox";

type Subpage = "main" | "hallOfFame" | "changelog" | "team";

const VIT_ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  vtop: { icon: GraduationCap, tone: "sky" },
  lms: { icon: BookOpen, tone: "emerald" },
  site: { icon: Globe, tone: "violet" },
  help: { icon: LifeBuoy, tone: "red" },
  events: { icon: CalendarHeart, tone: "amber" },
};

/** What we keep and where, in words anyone can check against the privacy policy. */
const PRIVACY_FACTS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Smartphone,
    title: "On your device",
    text: "Your marks, attendance, timetable, tasks and saved logins are kept in this browser.",
  },
  {
    icon: Server,
    title: "On our server",
    text: "It signs in to VTOP for you and sends your data back. It never saves your password.",
  },
  {
    icon: LockKeyhole,
    title: "Your password",
    text: "Saved encrypted on this device. Remove it any time in Settings, under VTOP login.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "What we count",
    text: "Which features get used, without your name, register number, marks or attendance.",
  },
];

/** Every box under the About card. Shared by the About page and Settings → About. */
export default function ResourcesSection({ setActiveSubpage }: { setActiveSubpage: (page: Subpage) => void }) {
  const { setActiveTab } = useDashboardNavigator();

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <SettingBox name="Help and feedback" icon={LifeBuoy} tone="red">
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
            hint="Check if AmazeCC's servers are working."
            icon={Activity}
            tone="emerald"
            href="/status"
          />
        </SettingBox>

        <SettingBox name="Privacy" icon={ShieldCheck} tone="emerald">
          {PRIVACY_FACTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3 px-4 py-3.5">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-text-heading" aria-hidden />
              <p className="min-w-0 text-sm leading-relaxed text-text-primary">
                <span className="block text-base font-bold text-text-heading">{title}</span>
                {text}
              </p>
            </div>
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
