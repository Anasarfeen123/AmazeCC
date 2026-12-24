"use client";

/**
 * The sidebar's page list: rows, and sections (Academics, Hostel, Tools) that
 * open in place. The open sidebar and the collapsed rail's pop-up menus both
 * use it, so a page looks and behaves the same in either.
 */
import type { KeyboardEvent } from "react";
import { ChevronDown, ExternalLink, type LucideIcon } from "lucide-react";
import type { CurrentRow } from "@/lib/navigation/currentRow";

export type SidebarRow = {
  id: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** Opens a separate page in a new tab (the FFCS planner). */
  isExternal?: boolean;
  /** Pages inside this section, listed under it when open. */
  children?: SidebarRow[];
};

// Shorter rows on laptop-height screens, so more pages show without scrolling.
const ROW =
  "group flex w-full min-h-11 cursor-pointer items-center gap-3 rounded-[10px] border-2 px-3 py-1.5 text-left text-sm transition-colors duration-150 [@media(max-height:860px)]:min-h-9 [@media(max-height:860px)]:py-1";
const ROW_IDLE = "border-transparent font-medium text-text-primary hover:bg-surface-hover";
const ROW_CURRENT = "border-border-ink bg-highlight font-semibold text-highlight-foreground shadow-brutal-sm";

export function SidebarRowButton({
  row,
  current,
  expanded,
  onClick,
  onKeyDown,
}: {
  row: Omit<SidebarRow, "onSelect" | "children">;
  current: boolean;
  /** Set for sections only. */
  expanded?: boolean;
  onClick: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>, action: () => void) => void;
}) {
  const Icon = row.icon;
  return (
    <button
      type="button"
      data-sidebar-nav="true"
      data-active={current}
      aria-current={current ? "page" : undefined}
      aria-expanded={expanded}
      aria-label={row.isExternal ? `${row.label} (opens in a new tab)` : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown ? (event) => onKeyDown(event, onClick) : undefined}
      className={`${ROW} ${current ? ROW_CURRENT : ROW_IDLE}`}
    >
      <Icon
        className={`h-[18px] w-[18px] shrink-0 stroke-[2.2] ${current ? "text-highlight-foreground" : "text-text-muted"}`}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate">{row.label}</span>
      {expanded !== undefined ? (
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
          aria-hidden
        />
      ) : row.isExternal ? (
        <ExternalLink className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
      ) : null}
    </button>
  );
}

export default function SidebarRows({
  rows,
  current,
  openSection,
  onSectionClick,
  onNavigate,
  onKeyDown,
}: {
  rows: SidebarRow[];
  current: CurrentRow | null;
  openSection: string | null;
  onSectionClick: (row: SidebarRow) => void;
  /** After a page (not a section) was chosen. */
  onNavigate?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>, action: () => void) => void;
}) {
  return (
    <ul className="space-y-0.5">
      {rows.map((row) => {
        const here = current?.row === row.id;
        if (!row.children?.length) {
          return (
            <li key={row.id}>
              <SidebarRowButton
                row={row}
                current={here}
                onClick={() => {
                  row.onSelect();
                  onNavigate?.();
                }}
                onKeyDown={onKeyDown}
              />
            </li>
          );
        }
        const open = openSection === row.id;
        // The page inside takes the highlight while its section is open;
        // closed (or with no row for that page), the section itself does.
        const childHere = here && row.children.some((c) => c.id === current?.child);
        return (
          <li key={row.id} data-section={row.id}>
            <SidebarRowButton
              row={row}
              current={here && !(open && childHere)}
              expanded={open}
              onClick={() => onSectionClick(row)}
              onKeyDown={onKeyDown}
            />
            {open ? (
              <ul
                aria-label={row.label}
                className="ml-5 mt-0.5 space-y-0.5 border-l-2 border-border-muted pl-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
              >
                {row.children.map((child) => (
                  <li key={child.id}>
                    <SidebarRowButton
                      row={child}
                      current={childHere && child.id === current?.child}
                      onClick={() => {
                        child.onSelect();
                        onNavigate?.();
                      }}
                      onKeyDown={onKeyDown}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
