"use client";

import type { ReactNode } from "react";

export interface UniCCStatsStripCard {
  id: string;
  label: ReactNode;
  value: ReactNode;
  onSelect?: () => void;
  ariaLabel?: string;
  privacyCategory?: string;
}

export interface UniCCStatsStripProps {
  cards: UniCCStatsStripCard[];
}

const CARD_BASE_CLASS =
  "flex min-h-20 flex-col items-center justify-center rounded-xl border border-border-muted bg-surface p-3.5 text-center transition-[background-color,border-color] duration-150 motion-reduce:transition-none";
const CARD_FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** A responsive, balanced strip of compact dashboard statistics for UniCC. */
export default function UniCCStatsStrip({ cards }: UniCCStatsStripProps) {
  return (
    <div
      aria-label="Dashboard statistics"
      data-privacy-zone="home"
      className="mx-auto w-full max-w-6xl px-4 py-3"
      role="region"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-flow-col md:auto-cols-fr">
        {cards.map((card) => {
          const content = (
            <>
              <h3 className="text-xs font-medium tracking-normal text-text-muted">{card.label}</h3>
              <p
                data-private={card.privacyCategory}
                className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-text-heading"
              >
                {card.value}
              </p>
            </>
          );
          const className = CARD_BASE_CLASS;

          return card.onSelect ? (
            <button
              key={card.id}
              data-unicc-stat={card.id}
              aria-label={card.ariaLabel}
              className={`${className} ${CARD_FOCUS_CLASS} cursor-pointer hover:border-border-strong hover:bg-surface-secondary`}
              onClick={card.onSelect}
              type="button"
            >
              {content}
            </button>
          ) : (
            <article key={card.id} data-unicc-stat={card.id} aria-label={card.ariaLabel} className={className}>
              {content}
            </article>
          );
        })}
      </div>
    </div>
  );
}
