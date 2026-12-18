interface ProgressRailProps {
  currentOrder: number;
  totalSteps: number;
  currentTitle: string;
  filtered?: boolean;
}

export function ProgressRail({ currentOrder, totalSteps, currentTitle, filtered = false }: ProgressRailProps) {
  const safeTotal = Math.max(1, totalSteps);
  const safeOrder = Math.max(1, Math.min(safeTotal, currentOrder));
  const percent = Math.round((safeOrder / safeTotal) * 100);

  return (
    <div className="progress-rail" data-filtered={filtered}>
      <div className="progress-rail__meta">
        <span className="progress-rail__count">
          Step {safeOrder} of {safeTotal}
        </span>
        <span className="progress-rail__title" title={currentTitle}>
          {currentTitle}
        </span>
      </div>
      <div
        className="progress-rail__track"
        role="progressbar"
        aria-label="Journey progress"
        aria-valuemin={1}
        aria-valuemax={safeTotal}
        aria-valuenow={safeOrder}
        aria-valuetext={`Step ${safeOrder} of ${safeTotal}: ${currentTitle}${filtered ? '. Country-specific steps only.' : ''}`}
      >
        <span className="progress-rail__fill" style={{ width: `${percent}%` }} />
        <span className="progress-rail__ticks" aria-hidden="true">
          {Array.from({ length: safeTotal }, (_, index) => (
            <span key={index} className={`progress-rail__tick ${index < safeOrder ? 'is-complete' : ''}`} />
          ))}
        </span>
      </div>
    </div>
  );
}
