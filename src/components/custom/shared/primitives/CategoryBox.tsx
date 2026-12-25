import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TONE_ICON_TILE } from "@/lib/uiTokens";

export const CATEGORY_BOX = "overflow-hidden rounded-[16px] border-2 !border-border-ink bg-surface shadow-brutal-sm";

/** One category: a box with a solid colour title bar (owner, 2026-12-25). Used by Tools, Settings, Profile and About. */
export default function CategoryBox({
  name,
  icon: Icon,
  tone,
  as: Heading = "h3",
  children,
}: {
  name: string;
  icon: LucideIcon;
  /** Key of `TONE_ICON_TILE`. */
  tone: string;
  as?: "h2" | "h3";
  children: ReactNode;
}) {
  return (
    <section aria-label={name} className={CATEGORY_BOX}>
      <div
        className={`flex min-h-11 items-center gap-2.5 border-b-2 !border-border-ink px-3.5 tone-fill ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-5 w-5 shrink-0" strokeWidth={2.4} aria-hidden />
        <Heading className="font-title text-lg font-extrabold leading-none">{name}</Heading>
      </div>
      {children}
    </section>
  );
}
