"use client";

import { moduleTone } from "@/lib/uiTokens";
import { navigateToFFCSPlanner } from "@/lib/ffcsNavigation";
import { FEATURE_FLAGS, useShownFeatures, type SwitchedFeature } from "@/lib/featureSwitches";
import CategoryBox from "../shared/primitives/CategoryBox";
import CellGrid from "../shared/primitives/CellGrid";
import TwoLineName from "../shared/primitives/TwoLineName";
import TitleBlock from "../shared/primitives/TitleBlock";
import {
  Users,
  Car,
  DoorOpen,
  Compass,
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

/** Every tool as a button, in colour boxes, so a phone shows them without scrolling. */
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
            <CellGrid
              items={group.tools}
              cell={({ id, title, text, icon: Icon }, wide) => (
                <button
                  type="button"
                  onClick={() => (id === "ffcs" ? navigateToFFCSPlanner() : setActiveToolsSubTab(id))}
                  className={`flex w-full min-w-0 cursor-pointer items-center bg-surface text-text-heading transition-colors hover:bg-surface-secondary focus-visible:outline-2 focus-visible:-outline-offset-4 active:bg-surface-secondary ${
                    wide
                      ? "min-h-20 gap-3 px-3.5 py-3 text-left"
                      : "min-h-[116px] flex-col gap-2.5 px-1.5 pb-4 pt-4 text-center md:px-3"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 !border-border-ink tone-fill ${moduleTone(id)}`}
                  >
                    <Icon className="h-6 w-6 stroke-[2.2]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-tight">
                      {wide ? title : <TwoLineName name={title} />}
                    </span>
                    {/* Phones get the short button menu; there is room to explain on a computer. */}
                    <span className="mt-1 hidden text-xs leading-snug text-text-muted md:block">{text}</span>
                  </span>
                </button>
              )}
            />
          </CategoryBox>
        ))}
      </div>
    </div>
  );
}
