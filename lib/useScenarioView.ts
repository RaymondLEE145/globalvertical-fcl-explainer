'use client';

import { useMemo } from 'react';
import { getScenario, getStepIndexById, getVisibleSteps } from './scenarios';
import { useScenarioStore } from './store';
import type { Scenario, ScenarioStep } from './types';

export interface ScenarioView {
  scenario: Scenario;
  allSteps: ScenarioStep[];
  visibleSteps: ScenarioStep[];
  currentStep: ScenarioStep;
  currentIndex: number;
  onlyCountrySpecific: boolean;
}

export function useScenarioView(): ScenarioView {
  const country = useScenarioStore((state) => state.country);
  const tradeTerm = useScenarioStore((state) => state.tradeTerm);
  const serviceScope = useScenarioStore((state) => state.serviceScope);
  const loadingMode = useScenarioStore((state) => state.loadingMode);
  const stepId = useScenarioStore((state) => state.stepId);
  const onlyCountrySpecific = useScenarioStore((state) => state.onlyCountrySpecific);

  const scenario = useMemo(
    () => getScenario({ country, tradeTerm, serviceScope, loadingMode }),
    [country, tradeTerm, serviceScope, loadingMode]
  );

  const visibleSteps = useMemo(
    () => getVisibleSteps(scenario, onlyCountrySpecific),
    [scenario, onlyCountrySpecific]
  );

  const currentIndex = useMemo(() => {
    if (!stepId) return 0;
    return getStepIndexById(visibleSteps, stepId);
  }, [stepId, visibleSteps]);

  const currentStep = visibleSteps[currentIndex] ?? visibleSteps[0] ?? scenario.steps[0];

  return {
    scenario,
    allSteps: scenario.steps,
    visibleSteps,
    currentStep,
    currentIndex,
    onlyCountrySpecific
  };
}
