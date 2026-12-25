import type { ReactNode } from "react";

/**
 * Cells three across, ruled by the gaps between them. The last row stretches to
 * fill the box, so there is never a hole: one page left over spans it, two
 * split it. Used by More and Tools.
 */
export default function CellGrid<T extends { id: string }>({
  items,
  cell,
}: {
  items: T[];
  cell: (item: T, wide: boolean) => ReactNode;
}) {
  const over = items.length % 3;
  return (
    <div className="grid grid-cols-6 gap-0.5 bg-border-ink">
      {items.map((e, i) => {
        const wide = i >= items.length - over;
        return (
          <div key={e.id} className={`flex min-w-0 ${!wide ? "col-span-2" : over === 1 ? "col-span-6" : "col-span-3"}`}>
            {cell(e, wide)}
          </div>
        );
      })}
    </div>
  );
}
