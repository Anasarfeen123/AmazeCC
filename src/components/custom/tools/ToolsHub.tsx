"use client";

import { moduleTone } from "@/lib/uiTokens";
import { navigateToFFCSPlanner } from "@/lib/ffcsNavigation";
import { FEATURE_FLAGS, useShownFeatures, type SwitchedFeature } from "@/lib/featureSwitches";
import CategoryBox from "../shared/primitives/CategoryBox";
import TitleBlock from "../shared/primitives/TitleBlock";
import {
  Users,
  Car,
  DoorOpen,
  Compass,
  ChevronRight,
  Gauge,
  GraduationCap,
  Sparkles,
  CheckSquare,
  FileQuestion,
  Target,
  type LucideIcon,
} from "lucide-react";

interface ToolsHubProps {
  setActiveToolsSubTab: (subTab: string) => void;
  setActiveTab?: (tab: string) => void;
}

interface Tool {
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

const GROUPS: Array<{ name: string; icon: LucideIcon; tone: string; tools: Tool[] }> = [
  {
    name: "Stay on track",
    icon: Target,
    tone: "amber",
    tools: [
      {
        id: "attendance-predictor",
        title: "Skip plan",
        text: "See how many classes you can miss and stay safe.",
        icon: Gauge,
      },
      {
        id: "marks-predictor",
        title: "Grade predictor",
        text: "Find the FAT marks you need for each grade.",
        icon: Sparkles,
      },
      {
        id: "tasks",
        title: "Tasks & Schedule",
        text: "Homework, tests and a focus timer in one place.",
        icon: CheckSquare,
      },
    ],
  },
  {
    name: "Study and plan",
    icon: GraduationCap,
    tone: "emerald",
    tools: [
      { id: "qbank", title: "Question Bank", text: "CAT and FAT papers from past years.", icon: FileQuestion },
      { id: "free-class", title: "Free Classrooms", text: "Find an empty room to study in.", icon: DoorOpen },
      { id: "ffcs", title: "FFCS Planner", text: "Build next semester's timetable without clashes.", icon: Compass },
    ],
  },
  {
    name: "With friends",
    icon: Users,
    tone: "blue",
    tools: [
      { id: "social", title: "Social", text: "Share timetables and find a free slot together.", icon: Users },
      { id: "cabshare", title: "Cab Share", text: "Find people to split a cab with.", icon: Car },
    ],
  },
];

/** Every tool, in the same boxes as the More menu. */
export default function ToolsHub({ setActiveToolsSubTab }: ToolsHubProps) {
  const shownFeatures = useShownFeatures();
  const isShown = (id: string) => !(id in FEATURE_FLAGS) || shownFeatures.includes(id as SwitchedFeature);
  const groups = GROUPS.map((g) => ({ ...g, tools: g.tools.filter((t) => isShown(t.id)) })).filter(
    (g) => g.tools.length > 0,
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 pb-2 text-left md:pb-8">
      <TitleBlock title="Tools" subtitle="Plan your attendance, marks and study time" />

      <div className="grid items-start gap-5 md:grid-cols-2">
        {groups.map((group) => (
          <CategoryBox key={group.name} name={group.name} icon={group.icon} tone={group.tone} as="h2">
            <ul className="divide-y-2 divide-border-ink">
              {group.tools.map(({ id, title, text, icon: Icon }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => (id === "ffcs" ? navigateToFFCSPlanner() : setActiveToolsSubTab(id))}
                    className="group flex min-h-[76px] w-full cursor-pointer items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-surface-secondary focus-visible:outline-2 focus-visible:-outline-offset-4 active:bg-surface-secondary"
                  >
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 !border-border-ink tone-fill ${moduleTone(id)}`}
                    >
                      <Icon className="h-6 w-6 stroke-[2.2]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-title text-base font-bold leading-tight text-text-heading">
                        {title}
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-text-muted">{text}</span>
                    </span>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                      aria-hidden
                    />
                  </button>
                </li>
              ))}
            </ul>
          </CategoryBox>
        ))}
      </div>
    </div>
  );
}
