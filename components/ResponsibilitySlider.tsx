'use client';

import { AnimatePresence, motion, useReducedMotion, type MotionStyle, type Transition } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { RESPONSIBILITY_COPY } from '@/lib/copy';
import { useScenarioView } from '@/lib/useScenarioView';
import { getResponsibilityRanges, getZoneForValue, SERVICE_SCOPES, TRADE_TERMS } from '@/lib/terms';
import type { ServiceScope, TradeTerm } from '@/lib/types';

type BoundaryKind = 'term' | 'scope' | null;

interface CalloutContent {
  tag: string;
  title: string;
  text: string;
}

function zoneCopy(zone: 'seller' | 'gv' | 'buyer', term: TradeTerm, scope: ServiceScope): CalloutContent {
  const termInfo = TRADE_TERMS[term];
  if (zone === 'seller') {
    return {
      tag: RESPONSIBILITY_COPY.zoneTag,
      title: 'Seller zone',
      text: `${RESPONSIBILITY_COPY.sellerZone} ${termInfo.riskLine}`
    };
  }
  if (zone === 'gv') {
    return {
      tag: RESPONSIBILITY_COPY.zoneTag,
      title: 'GlobalVertical zone',
      text: `${RESPONSIBILITY_COPY.gvZone} Under ${term}, ${termInfo.gvRole}.`
    };
  }
  return {
    tag: RESPONSIBILITY_COPY.zoneTag,
    title: 'Buyer zone',
    text:
      scope === 'DDP'
        ? 'Buyer zone: your side stays on point for accurate product data, permits and receiving the cargo at the door. Under DDP, the border work is handled by GlobalVertical.'
        : 'Buyer zone: your side is on point for import clearance, duties and taxes, and receiving the cargo. GlobalVertical delivers once your release is confirmed.'
  };
}

export function ResponsibilitySlider() {
  const { scenario } = useScenarioView();
  const term = scenario.tradeTerm;
  const scope = scenario.serviceScope;
  const ranges = useMemo(() => getResponsibilityRanges(term, scope), [term, scope]);
  const [lens, setLens] = useState<number>(() => ranges.gvEnd);
  const [activeBoundary, setActiveBoundary] = useState<BoundaryKind>('scope');
  const [showCallout, setShowCallout] = useState(false);
  const initializedRef = useRef(false);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (!initializedRef.current) return;
    setLens(ranges.sellerEnd);
    setActiveBoundary('term');
    setShowCallout(true);
  }, [term, ranges.sellerEnd]);

  useEffect(() => {
    if (!initializedRef.current) return;
    setLens(ranges.gvEnd);
    setActiveBoundary('scope');
    setShowCallout(true);
    // The import handoff moves only when the service scope changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  useEffect(() => {
    initializedRef.current = true;
  }, []);

  const segmentTransition: Transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.42, ease: 'easeOut' };
  const calloutTransition: Transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: 'easeOut' };

  const stops = useMemo(() => {
    const sellerMid = Math.max(1, Math.round(ranges.sellerEnd / 2));
    const gvMid = Math.round((ranges.sellerEnd + ranges.gvEnd) / 2);
    const buyerMid = Math.round((ranges.gvEnd + 100) / 2);
    return [sellerMid, ranges.sellerEnd, gvMid, ranges.gvEnd, buyerMid];
  }, [ranges]);

  const applyLens = (value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    setLens(clamped);
    setShowCallout(true);
    if (Math.abs(clamped - ranges.sellerEnd) <= 3) setActiveBoundary('term');
    else if (Math.abs(clamped - ranges.gvEnd) <= 3) setActiveBoundary('scope');
    else setActiveBoundary(null);
  };

  const handleRangeKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    let nextValue: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      const next = stops.find((stop) => stop > lens + 0.5);
      nextValue = next ?? stops[0];
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      const previous = [...stops].reverse().find((stop) => stop < lens - 0.5);
      nextValue = previous ?? stops[stops.length - 1];
    } else if (event.key === 'Home') {
      nextValue = stops[0];
    } else if (event.key === 'End') {
      nextValue = stops[stops.length - 1];
    }
    if (nextValue === null) return;
    event.preventDefault();
    applyLens(nextValue);
  };

  const focusBoundary = (kind: Exclude<BoundaryKind, null>) => {
    setShowCallout(true);
    if (kind === 'term') {
      setLens(ranges.sellerEnd);
      setActiveBoundary('term');
    } else {
      setLens(ranges.gvEnd);
      setActiveBoundary('scope');
    }
  };

  const inspectZone = (zone: 'seller' | 'gv' | 'buyer') => {
    const center =
      zone === 'seller'
        ? Math.max(1, Math.round(ranges.sellerEnd / 2))
        : zone === 'gv'
          ? Math.round((ranges.sellerEnd + ranges.gvEnd) / 2)
          : Math.round((ranges.gvEnd + 100) / 2);
    setLens(center);
    setActiveBoundary(null);
    setShowCallout(true);
  };

  const currentZone = getZoneForValue(lens, ranges);
  const termInfo = TRADE_TERMS[term];
  const scopeInfo = SERVICE_SCOPES[scope];

  const callout: CalloutContent = activeBoundary
    ? activeBoundary === 'term'
      ? {
          tag: RESPONSIBILITY_COPY.calloutTag,
          title: `${termInfo.handoffTitle} · ${term}`,
          text: termInfo.boundaryCopy
        }
      : {
          tag: RESPONSIBILITY_COPY.calloutTag,
          title: `${scopeInfo.handoffTitle}`,
          text: scopeInfo.boundaryCopy
        }
    : zoneCopy(currentZone, term, scope);

  const calloutKey = activeBoundary
    ? `${activeBoundary}-${term}-${scope}`
    : `zone-${currentZone}-${term}-${scope}`;
  const calloutPosition =
    activeBoundary === 'term' ? ranges.sellerEnd : activeBoundary === 'scope' ? ranges.gvEnd : lens;
  const zoneTitle = callout.title === 'Seller zone' || callout.title === 'GlobalVertical zone' || callout.title === 'Buyer zone'
    ? `${callout.title} · ${Math.round(lens)}%`
    : callout.title;

  const rangeText = activeBoundary
    ? `${callout.title}, ${Math.round(lens)} percent`
    : `${currentZone === 'seller' ? 'Seller' : currentZone === 'gv' ? 'GlobalVertical' : 'Buyer'} zone, ${Math.round(lens)} percent`;

  return (
    <section className="resp-card" aria-labelledby="responsibility-title">
      <div className="resp-head">
        <div className="resp-head__copy">
          <p className="eyebrow">Responsibility rail</p>
          <h2 id="responsibility-title" className="resp-title">
            {RESPONSIBILITY_COPY.title}
          </h2>
          <p className="resp-subtitle">{RESPONSIBILITY_COPY.subtitle}</p>
        </div>
        <div className="resp-jumps hidden md:flex" role="group" aria-label="Jump to a responsibility handoff">
          <button
            type="button"
            className={`handoff-chip ${activeBoundary === 'term' ? 'is-active' : ''}`}
            onClick={() => focusBoundary('term')}
            aria-pressed={activeBoundary === 'term'}
          >
            <span className="handoff-chip__dot handoff-chip__dot--term" aria-hidden="true" />
            {RESPONSIBILITY_COPY.termHandoffChip}
          </button>
          <button
            type="button"
            className={`handoff-chip ${activeBoundary === 'scope' ? 'is-active' : ''}`}
            onClick={() => focusBoundary('scope')}
            aria-pressed={activeBoundary === 'scope'}
          >
            <span className="handoff-chip__dot handoff-chip__dot--scope" aria-hidden="true" />
            {RESPONSIBILITY_COPY.importHandoffChip}
          </button>
        </div>
      </div>

      <div className="resp-rail-wrap">
        <div className="resp-rail" style={{ '--seller-end': `${ranges.sellerEnd}%`, '--gv-end': `${ranges.gvEnd}%` } as CSSProperties}>
          <motion.div
            className="resp-glow"
            aria-hidden="true"
            initial={false}
            animate={{ left: `${ranges.sellerEnd}%`, width: `${ranges.gvEnd - ranges.sellerEnd}%` }}
            transition={segmentTransition}
          />
          <div className="resp-track" aria-hidden="true">
            <motion.div
              className="resp-seg resp-seg--seller"
              initial={false}
              style={{ width: `${ranges.sellerEnd}%` }}
              animate={{ width: `${ranges.sellerEnd}%` }}
              transition={segmentTransition}
            />
            <motion.div
              className="resp-seg resp-seg--gv"
              initial={false}
              style={{ left: `${ranges.sellerEnd}%`, width: `${ranges.gvEnd - ranges.sellerEnd}%` }}
              animate={{ left: `${ranges.sellerEnd}%`, width: `${ranges.gvEnd - ranges.sellerEnd}%` }}
              transition={segmentTransition}
            />
            <motion.div
              className="resp-seg resp-seg--buyer"
              initial={false}
              style={{ left: `${ranges.gvEnd}%`, width: `${100 - ranges.gvEnd}%` }}
              animate={{ left: `${ranges.gvEnd}%`, width: `${100 - ranges.gvEnd}%` }}
              transition={segmentTransition}
            />
          </div>
          <div className="resp-pins" aria-hidden="true">
            <span className="resp-pin" style={{ left: `${ranges.sellerEnd}%` }} />
            <span className="resp-pin" style={{ left: `${ranges.gvEnd}%` }} />
          </div>
          <input
            type="range"
            className="resp-range"
            min={0}
            max={100}
            step={1}
            value={lens}
            onChange={(event) => applyLens(Number(event.target.value))}
            onKeyDown={handleRangeKeyDown}
            aria-label={RESPONSIBILITY_COPY.sliderLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(lens)}
            aria-valuetext={rangeText}
          />
        </div>
        <div className="resp-scale" aria-hidden="true">
          <span>China origin</span>
          <span>Destination delivery</span>
        </div>
      </div>

      <div className="resp-legend" role="group" aria-label="Inspect responsibility zones">
        <button
          type="button"
          className={`legend-zone legend-zone--seller ${currentZone === 'seller' && !activeBoundary ? 'is-active' : ''}`}
          onClick={() => inspectZone('seller')}
          aria-label={`Inspect Seller zone, ${Math.round(ranges.seller[0])} to ${Math.round(ranges.seller[1])} percent`}
        >
          <span className="legend-zone__dot" aria-hidden="true" />
          <span className="legend-zone__name">Seller</span>
          <span className="legend-zone__range">
            {Math.round(ranges.seller[0])}–{Math.round(ranges.seller[1])}%
          </span>
        </button>
        <button
          type="button"
          className={`legend-zone legend-zone--gv ${currentZone === 'gv' && !activeBoundary ? 'is-active' : ''}`}
          onClick={() => inspectZone('gv')}
          aria-label={`Inspect GlobalVertical zone, ${Math.round(ranges.gv[0])} to ${Math.round(ranges.gv[1])} percent`}
        >
          <span className="legend-zone__dot" aria-hidden="true" />
          <span className="legend-zone__name">GlobalVertical</span>
          <span className="legend-zone__range">
            {Math.round(ranges.gv[0])}–{Math.round(ranges.gv[1])}%
          </span>
        </button>
        <button
          type="button"
          className={`legend-zone legend-zone--buyer ${currentZone === 'buyer' && !activeBoundary ? 'is-active' : ''}`}
          onClick={() => inspectZone('buyer')}
          aria-label={`Inspect Buyer zone, ${Math.round(ranges.buyer[0])} to ${Math.round(ranges.buyer[1])} percent`}
        >
          <span className="legend-zone__dot" aria-hidden="true" />
          <span className="legend-zone__name">Buyer</span>
          <span className="legend-zone__range">
            {Math.round(ranges.buyer[0])}–{Math.round(ranges.buyer[1])}%
          </span>
        </button>
      </div>

      {showCallout ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={calloutKey}
            className="resp-callout"
            style={{ '--pin-x': `${Math.max(4, Math.min(96, calloutPosition))}%` } as MotionStyle}
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={calloutTransition}
            role="note"
            aria-label="Responsibility explanation"
          >
            <div className="resp-callout__top">
              <span className="resp-callout__tag">{callout.tag}</span>
              {activeBoundary === 'term' ? (
                <span className="resp-callout__pct">{Math.round(lens)}% · Seller ends</span>
              ) : activeBoundary === 'scope' ? (
                <span className="resp-callout__pct">{Math.round(lens)}% · Import handoff</span>
              ) : (
                <span className="resp-callout__pct">{Math.round(lens)}%</span>
              )}
            </div>
            <p className="resp-callout__title">{zoneTitle}</p>
            <p className="resp-callout__text">{callout.text}</p>
          </motion.div>
        </AnimatePresence>
      ) : null}

      <p className="resp-footnote">{RESPONSIBILITY_COPY.sliderFootnote}</p>
    </section>
  );
}
