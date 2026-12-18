'use client';

import { useEffect, useState } from 'react';
import { useScenarioStore } from '@/lib/store';
import { useScenarioView } from '@/lib/useScenarioView';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { Sheet } from './Sheet';
import { StepCard } from './StepCard';

interface MobileStepDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileStepDrawer({ open, onClose }: MobileStepDrawerProps) {
  const { scenario, allSteps, visibleSteps, currentStep, currentIndex } = useScenarioView();
  const goToAdjacentStep = useScenarioStore((state) => state.goToAdjacentStep);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const atStart = currentIndex <= 0;
  const atEnd = currentIndex >= visibleSteps.length - 1;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      titleId="mobile-step-sheet-title"
      eyebrow={`Step ${currentStep.order} of ${allSteps.length} · ${scenario.tradeTerm} · ${scenario.serviceScope}`}
      title={currentStep.title}
      variant={isDesktop ? 'right' : 'bottom'}
      closeLabel="Close step details"
      className="mobile-step-sheet"
      footer={
        <div className="step-sheet-nav">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => goToAdjacentStep(-1)}
            disabled={atStart}
          >
            <ChevronLeftIcon size={18} />
            Previous step
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => goToAdjacentStep(1)}
            disabled={atEnd}
          >
            Next step
            <ChevronRightIcon size={18} />
          </button>
        </div>
      }
    >
      <StepCard step={currentStep} totalSteps={allSteps.length} countryCode={scenario.country} />
    </Sheet>
  );
}
