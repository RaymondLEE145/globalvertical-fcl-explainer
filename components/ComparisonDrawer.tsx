'use client';

import { COMPARISON_COPY } from '@/lib/copy';
import { getComparisonRows } from '@/lib/copy';
import { useScenarioStore } from '@/lib/store';
import { useScenarioView } from '@/lib/useScenarioView';
import { CheckIcon } from './Icons';
import { Sheet } from './Sheet';

interface ComparisonDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ComparisonDrawer({ open, onClose }: ComparisonDrawerProps) {
  const { scenario } = useScenarioView();
  const setSelection = useScenarioStore((state) => state.setSelection);
  const rows = getComparisonRows(scenario.country, scenario.tradeTerm, scenario.serviceScope);
  const current = scenario.serviceScope;

  const chooseScope = (scope: 'DAP' | 'DDP') => {
    if (scope !== current) setSelection({ serviceScope: scope });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      titleId="comparison-drawer-title"
      eyebrow={COMPARISON_COPY.eyebrow}
      title={COMPARISON_COPY.title}
      description={COMPARISON_COPY.subtitle}
      variant="right"
      closeLabel={COMPARISON_COPY.close}
      footer={
        <div className="compare-actions">
          {(['DAP', 'DDP'] as const).map((scope) => {
            const selected = current === scope;
            return (
              <button
                key={scope}
                type="button"
                className={`btn ${selected ? 'btn--primary' : 'btn--secondary'} btn--full`}
                onClick={() => chooseScope(scope)}
                aria-label={selected ? `${scope} is the current selection. Close comparison.` : `${COMPARISON_COPY.switchToDap.replace('DAP', scope)} and close comparison.`}
              >
                {selected ? <CheckIcon size={18} /> : null}
                <span>{selected ? `${COMPARISON_COPY.chooseCurrent} · ${scope}` : `${COMPARISON_COPY.choose} ${scope}`}</span>
              </button>
            );
          })}
        </div>
      }
    >
      <div className="compare-head-row" aria-hidden="true">
        <span>Responsibility</span>
        <span className={`compare-col-head ${current === 'DAP' ? 'is-current' : ''}`}>
          DAP
          {current === 'DAP' ? <small>{COMPARISON_COPY.current}</small> : <small>Buyer clears import</small>}
        </span>
        <span className={`compare-col-head ${current === 'DDP' ? 'is-current' : ''}`}>
          DDP
          {current === 'DDP' ? <small>{COMPARISON_COPY.current}</small> : <small>We clear import</small>}
        </span>
      </div>

      <div className="compare-rows">
        {rows.map((row) => (
          <div key={row.label} className="compare-row">
            <h3 className="compare-row__label">{row.label}</h3>
            <div className={`compare-cell ${current === 'DAP' ? 'is-current' : ''}`}>
              <span className="compare-cell__tag">DAP</span>
              <p>{row.dap}</p>
            </div>
            <div className={`compare-cell ${current === 'DDP' ? 'is-current' : ''}`}>
              <span className="compare-cell__tag">DDP</span>
              <p>{row.ddp}</p>
            </div>
          </div>
        ))}
      </div>

      <aside className="compare-note" aria-label="What DDP does not change">
        <p className="micro-label">What DDP does not change</p>
        <p>{COMPARISON_COPY.notChanged}</p>
      </aside>
    </Sheet>
  );
}
