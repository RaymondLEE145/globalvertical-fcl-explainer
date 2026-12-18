'use client';

import { useEffect, useState } from 'react';
import { HERO_COPY, SCENARIO_DEFAULTS } from '@/lib/copy';
import { getScenario } from '@/lib/scenarios';
import { loadStoredProgress, saveStoredProgress, useScenarioStore } from '@/lib/store';
import { buildScenarioQuery, parseUrlState } from '@/lib/urlState';
import { useScenarioView } from '@/lib/useScenarioView';
import { ComparisonDrawer } from './ComparisonDrawer';
import { DocumentChecklist } from './DocumentChecklist';
import { Footer } from './Footer';
import { MobileStepDrawer } from './MobileStepDrawer';
import { ResponsibilitySlider } from './ResponsibilitySlider';
import { ScenarioSelector } from './ScenarioSelector';
import { ScenePlayer } from './ScenePlayer';
import { ShareDialog } from './ShareDialog';
import { Sheet } from './Sheet';
import { SiteHeader } from './SiteHeader';
import { Timeline } from './Timeline';

function pickInitialState() {
  const parsed = parseUrlState(window.location.search);
  const stored = loadStoredProgress();

  if (parsed.hasScenarioParams) {
    const scenario = getScenario(parsed.selection);
    const stepId = parsed.hasStepParam && parsed.stepId ? parsed.stepId : scenario.steps[0]?.id ?? null;
    return {
      selection: parsed.selection,
      stepId,
      completedDocs: stored?.completedDocs ?? {},
      preferLite: stored?.preferLite ?? false,
      voiceEnabled: stored?.voiceEnabled ?? true
    };
  }

  if (stored) {
    return {
      selection: stored.selection,
      stepId: stored.stepId,
      completedDocs: stored.completedDocs,
      preferLite: stored.preferLite,
      voiceEnabled: stored.voiceEnabled
    };
  }

  const scenario = getScenario(SCENARIO_DEFAULTS);
  return {
    selection: SCENARIO_DEFAULTS,
    stepId: scenario.steps[0]?.id ?? null,
    completedDocs: {},
    preferLite: false,
    voiceEnabled: true
  };
}

export function HomeExperience() {
  const { scenario, currentStep } = useScenarioView();
  const ready = useScenarioStore((state) => state.ready);
  const completedDocs = useScenarioStore((state) => state.completedDocs);
  const preferLite = useScenarioStore((state) => state.preferLite);
  const voiceEnabled = useScenarioStore((state) => state.voiceEnabled);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [documentsOpen, setDocumentsOpen] = useState(false);

  useEffect(() => {
    useScenarioStore.getState().hydrate(pickInitialState());
  }, []);

  useEffect(() => {
    const applyLocation = () => {
      const parsed = parseUrlState(window.location.search);
      const stored = loadStoredProgress();
      let selection = stored?.selection ?? SCENARIO_DEFAULTS;
      let nextStepId: string | null = null;

      if (parsed.hasScenarioParams) {
        selection = parsed.selection;
        const scenarioForUrl = getScenario(selection);
        nextStepId =
          parsed.hasStepParam && parsed.stepId ? parsed.stepId : scenarioForUrl.steps[0]?.id ?? null;
      } else if (stored) {
        nextStepId = stored.stepId;
      } else {
        nextStepId = getScenario(SCENARIO_DEFAULTS).steps[0]?.id ?? null;
      }

      const state = useScenarioStore.getState();
      const sameSelection =
        state.country === selection.country &&
        state.tradeTerm === selection.tradeTerm &&
        state.serviceScope === selection.serviceScope &&
        state.loadingMode === selection.loadingMode;
      if (sameSelection && state.stepId === nextStepId) return;

      state.hydrate({
        selection,
        stepId: nextStepId,
        completedDocs: state.completedDocs,
        preferLite: state.preferLite,
        voiceEnabled: state.voiceEnabled,
        onlyCountrySpecific: state.onlyCountrySpecific
      });
    };

    window.addEventListener('popstate', applyLocation);
    return () => window.removeEventListener('popstate', applyLocation);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const query = buildScenarioQuery({
      country: scenario.country,
      tradeTerm: scenario.tradeTerm,
      serviceScope: scenario.serviceScope,
      loadingMode: scenario.loadingMode,
      stepId: currentStep.id
    });
    const nextUrl = `${window.location.pathname}?${query}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [ready, scenario.country, scenario.tradeTerm, scenario.serviceScope, scenario.loadingMode, currentStep.id]);

  useEffect(() => {
    if (!ready) return;
    saveStoredProgress({
      country: scenario.country,
      tradeTerm: scenario.tradeTerm,
      serviceScope: scenario.serviceScope,
      loadingMode: scenario.loadingMode,
      stepId: currentStep.id,
      completedDocs,
      preferLite,
      voiceEnabled
    });
  }, [
    ready,
    scenario.country,
    scenario.tradeTerm,
    scenario.serviceScope,
    scenario.loadingMode,
    currentStep.id,
    completedDocs,
    preferLite,
    voiceEnabled
  ]);

  return (
    <div className="app-shell app-shell--experience" id="top">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <SiteHeader
        onOpenDocuments={() => setDocumentsOpen(true)}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenShare={() => setShareOpen(true)}
      />

      <main id="main-content" className="page-main" tabIndex={-1}>
        <section id="simulator" className="experience" aria-labelledby="hero-title">
          <div className="container experience__inner">
            <div className="exp-top">
              <div className="exp-intro">
                <p className="eyebrow">{HERO_COPY.eyebrow}</p>
                <h1 id="hero-title" className="exp-title">
                  FCL Shipping Explained: <span>EXW, FOB, CIF with DAP &amp; DDP</span>
                </h1>
                <p className="exp-subtitle">{HERO_COPY.subtitleMobile}</p>
              </div>
              <div className="exp-selectors">
                <ScenarioSelector />
              </div>
            </div>

            <div className="exp-stage-wrap">
              <ScenePlayer onOpenDetails={() => setDetailsOpen(true)} />
            </div>

            <div className="exp-dock">
              <ResponsibilitySlider />
              <Timeline />
            </div>
          </div>
        </section>
      </main>

      <Footer onOpenDocuments={() => setDocumentsOpen(true)} onOpenCompare={() => setCompareOpen(true)} />

      <MobileStepDrawer open={detailsOpen} onClose={() => setDetailsOpen(false)} />
      <ComparisonDrawer open={compareOpen} onClose={() => setCompareOpen(false)} />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />

      <Sheet
        open={documentsOpen}
        onClose={() => setDocumentsOpen(false)}
        titleId="documents-sheet-title"
        eyebrow="Document pack"
        title="Document checklist"
        description="Filtered automatically for your current lane. Tick items as you collect them; progress stays on this device."
        variant="right"
        closeLabel="Close document checklist"
        className="documents-sheet"
      >
        <DocumentChecklist embedded />
      </Sheet>
    </div>
  );
}
