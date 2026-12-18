'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { TIMELINE_COPY, UI } from '@/lib/copy';
import { useScenarioStore } from '@/lib/store';
import { useScenarioView } from '@/lib/useScenarioView';
import type { ScenarioStep } from '@/lib/types';
import { CountryFlag } from './CountryFlag';
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from './Icons';
import { ProgressRail } from './ProgressRail';

interface DragState {
  pointerId: number;
  startX: number;
  startScroll: number;
  moved: boolean;
  captured: boolean;
}

export function Timeline() {
  const { scenario, allSteps, visibleSteps, currentStep, currentIndex, onlyCountrySpecific } = useScenarioView();
  const setStepId = useScenarioStore((state) => state.setStepId);
  const goToAdjacentStep = useScenarioStore((state) => state.goToAdjacentStep);
  const togglePlaying = useScenarioStore((state) => state.togglePlaying);
  const setPlaying = useScenarioStore((state) => state.setPlaying);
  const replayCurrentStep = useScenarioStore((state) => state.replayCurrentStep);
  const setOnlyCountrySpecific = useScenarioStore((state) => state.setOnlyCountrySpecific);
  const isPlaying = useScenarioStore((state) => state.isPlaying);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const scrollerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const dragStateRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const atStart = currentIndex <= 0;
  const atEnd = currentIndex >= visibleSteps.length - 1;

  const registerNode = useCallback((id: string, node: HTMLButtonElement | null) => {
    if (node) nodeRefs.current.set(id, node);
    else nodeRefs.current.delete(id);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const node = nodeRefs.current.get(currentStep.id);
    if (!scroller || !node) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    const target =
      scroller.scrollLeft +
      (nodeRect.left - scrollerRect.left) -
      (scroller.clientWidth - nodeRect.width) / 2;
    const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const nextLeft = Math.max(0, Math.min(max, target));
    scroller.scrollTo({
      left: nextLeft,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  }, [currentStep.id, visibleSteps.length, scenario.id, onlyCountrySpecific, prefersReducedMotion]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const handleWheel = (event: WheelEvent) => {
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const max = scroller.scrollWidth - scroller.clientWidth;
      if (max <= 1) return;
      const atLeftEdge = scroller.scrollLeft <= 0;
      const atRightEdge = scroller.scrollLeft >= max - 1;
      if ((event.deltaY < 0 && atLeftEdge) || (event.deltaY > 0 && atRightEdge)) return;
      event.preventDefault();
      scroller.scrollLeft += event.deltaY;
    };

    scroller.addEventListener('wheel', handleWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', handleWheel);
  }, []);

  const goToVisibleIndex = useCallback(
    (targetIndex: number, moveFocus = false) => {
      const target = visibleSteps[Math.max(0, Math.min(visibleSteps.length - 1, targetIndex))];
      if (!target) return;
      if (target.id !== currentStep.id) setStepId(target.id);
      if (moveFocus) {
        window.requestAnimationFrame(() => nodeRefs.current.get(target.id)?.focus());
      }
    },
    [currentStep.id, setStepId, visibleSteps]
  );

  const handleNodeKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToVisibleIndex(index + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToVisibleIndex(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToVisibleIndex(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToVisibleIndex(visibleSteps.length - 1, true);
    }
  };

  const handleNodeClick = (step: ScenarioStep) => {
    if (suppressClickRef.current) return;
    if (step.id === currentStep.id) replayCurrentStep();
    else setStepId(step.id);
  };

  const handlePlayToggle = () => {
    if (!isPlaying && atEnd) {
      const first = visibleSteps[0];
      if (first) {
        setStepId(first.id);
        setPlaying(true);
      }
      return;
    }
    togglePlaying();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: scroller.scrollLeft,
      moved: false,
      captured: false
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const scroller = scrollerRef.current;
    if (!drag || !scroller || event.pointerId !== drag.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(deltaX) > 6) {
      drag.moved = true;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.captured = true;
      } catch {
        drag.captured = false;
      }
      setIsDragging(true);
    }
    if (drag.moved) {
      scroller.scrollLeft = drag.startScroll - deltaX;
    }
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (drag.captured) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // pointer capture may already be released by the browser
      }
    }
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag && !drag.moved && event.pointerId === drag.pointerId) {
      dragStateRef.current = null;
    }
  };

  const nodes = useMemo(() => visibleSteps, [visibleSteps]);

  return (
    <section className="timeline-card" aria-labelledby="timeline-title" data-testid="timeline">
      <div className="timeline-head">
        <div className="timeline-head__copy">
          <p className="eyebrow">{TIMELINE_COPY.eyebrow}</p>
          <h2 id="timeline-title" className="timeline-title">
            {TIMELINE_COPY.title}
          </h2>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={onlyCountrySpecific}
          aria-label={UI.showOnlyCountry}
          className={`filter-switch ${onlyCountrySpecific ? 'is-on' : ''}`}
          onClick={() => setOnlyCountrySpecific(!onlyCountrySpecific)}
        >
          <span className="filter-switch__track" aria-hidden="true">
            <span className="filter-switch__thumb" />
          </span>
          <span className="filter-switch__label">{UI.showOnlyCountry}</span>
          <span className="filter-switch__short-label" aria-hidden="true">
            Country twist only
          </span>
        </button>
      </div>

      <ProgressRail
        currentOrder={currentStep.order}
        totalSteps={allSteps.length}
        currentTitle={currentStep.title}
        filtered={onlyCountrySpecific}
      />

      {onlyCountrySpecific ? (
        <p className="timeline-filter-note">
          <span className="timeline-filter-note__dot" aria-hidden="true" />
          {TIMELINE_COPY.filterActive}
        </p>
      ) : null}

      {nodes.length === 0 ? (
        <p className="timeline-empty">No steps match this filter. Turn it off to see the full journey.</p>
      ) : (
        <div className="timeline-scroller-wrap">
          <div
            ref={scrollerRef}
            className={`timeline-scroller ${isDragging ? 'is-dragging' : ''}`}
            role="group"
            aria-label="Shipment steps timeline. Use left and right arrow keys to move between steps."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={handlePointerLeave}
            onDragStart={(event) => event.preventDefault()}
          >
            <div className="timeline-track">
              {nodes.map((step, index) => {
                const isCurrent = step.id === currentStep.id;
                return (
                  <button
                    key={step.id}
                    ref={(node) => registerNode(step.id, node)}
                    type="button"
                    className={`timeline-node ${isCurrent ? 'is-current' : ''} ${step.isCountryTwist ? 'is-twist' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`Step ${step.order} of ${allSteps.length}: ${step.title}${step.isCountryTwist ? '. Country-specific step.' : ''}`}
                    data-step-id={step.id}
                    data-current={isCurrent ? 'true' : 'false'}
                    onClick={() => handleNodeClick(step)}
                    onKeyDown={(event) => handleNodeKeyDown(event, index)}
                  >
                    <span className="timeline-node__top">
                      <span className="timeline-node__num">{String(step.order).padStart(2, '0')}</span>
                      <span className="timeline-node__badges">
                        {step.isCountryTwist ? (
                          <span className="timeline-node__flag" aria-hidden="true">
                            <CountryFlag code={scenario.country} />
                          </span>
                        ) : null}
                        {step.milestone ? <span className="timeline-node__milestone" aria-hidden="true" /> : null}
                      </span>
                    </span>
                    <span className="timeline-node__title">{step.title}</span>
                    {isCurrent ? (
                      <motion.span
                        layoutId="timeline-current-underline"
                        className="timeline-node__underline"
                        aria-hidden="true"
                        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 30 }}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="timeline-transport" role="group" aria-label="Timeline playback controls">
        <button
          type="button"
          className="icon-btn icon-btn--soft timeline-transport__icon"
          onClick={() => goToAdjacentStep(-1)}
          disabled={atStart}
          aria-label={UI.previousStep}
          title={UI.previousStep}
        >
          <ChevronLeftIcon size={18} />
        </button>
        <button
          type="button"
          className="btn btn--primary timeline-transport__play"
          onClick={handlePlayToggle}
          aria-label={isPlaying ? TIMELINE_COPY.autoplayOn : TIMELINE_COPY.autoplayOff}
          aria-pressed={isPlaying}
          title={isPlaying ? TIMELINE_COPY.autoplayOn : TIMELINE_COPY.autoplayOff}
        >
          {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          <span>{isPlaying ? UI.pause : UI.play}</span>
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--soft timeline-transport__icon"
          onClick={() => goToAdjacentStep(1)}
          disabled={atEnd}
          aria-label={UI.nextStep}
          title={UI.nextStep}
        >
          <ChevronRightIcon size={18} />
        </button>
        <p className="timeline-transport__hint">{TIMELINE_COPY.hint}</p>
      </div>

      <p className="sr-only" aria-live="polite">
        Step {currentStep.order} of {allSteps.length}: {currentStep.title}
      </p>
    </section>
  );
}
