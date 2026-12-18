'use client';

import { useScenarioView } from '@/lib/useScenarioView';
import { useScenarioStore } from '@/lib/store';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { StepCard } from './StepCard';

export function DesktopStepPanel() {
  const { scenario, allSteps, visibleSteps, currentStep, currentIndex } = useScenarioView();
  const goToAdjacentStep = useScenarioStore((state) => state.goToAdjacentStep);
  const atStart = currentIndex <= 0;
  const atEnd = currentIndex >= visibleSteps.length - 1;

  return (
    <aside className="desktop-step-panel hidden lg:block" aria-label="Step detail panel">
      <div className="desktop-step-panel__inner">
        <div className="desktop-step-panel__top">
          <div>
            <p className="eyebrow">Step detail</p>
            <p className="desktop-step-panel__lane">{scenario.title}</p>
          </div>
          <div className="desktop-step-panel__nav" role="group" aria-label="Step navigation">
            <button
              type="button"
              className="icon-btn icon-btn--soft"
              onClick={() => goToAdjacentStep(-1)}
              disabled={atStart}
              aria-label="Previous step"
              title="Previous step"
            >
              <ChevronLeftIcon size={18} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--soft"
              onClick={() => goToAdjacentStep(1)}
              disabled={atEnd}
              aria-label="Next step"
              title="Next step"
            >
              <ChevronRightIcon size={18} />
            </button>
          </div>
        </div>

        <StepCard step={currentStep} totalSteps={allSteps.length} countryCode={scenario.country} />

        <div className="desktop-step-panel__footer">
          <button
            type="button"
            className="btn btn--secondary btn--full"
            onClick={() => goToAdjacentStep(1)}
            disabled={atEnd}
          >
            {atEnd ? 'Final step of this lane' : 'Continue to next step'}
            {!atEnd ? <ChevronRightIcon size={18} /> : null}
          </button>
        </div>
      </div>
    </aside>
  );
}
