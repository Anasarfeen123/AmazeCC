/** A flat progress bar. `edge` runs it along the bottom of a card instead of framing it. */
export function ProgressTrack({ progress, label, edge = false }: { progress: number; label: string; edge?: boolean }) {
  const value = Math.min(100, Math.max(0, Math.round(progress)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={
        edge
          ? "h-2 border-t-2 !border-border-ink bg-surface-secondary"
          : "h-5 overflow-hidden rounded-[6px] border-2 !border-border-ink bg-surface"
      }
    >
      <div
        className={`h-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${
          edge ? "bg-primary" : "border-r-2 !border-border-ink bg-mint"
        }`}
        style={{ width: `${Math.max(3, value)}%` }}
      />
    </div>
  );
}
