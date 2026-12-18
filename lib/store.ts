'use client';

import { create } from 'zustand';
import { SCENARIO_DEFAULTS } from './copy';
import { getScenario, getVisibleSteps } from './scenarios';
import {
  COUNTRY_CODES,
  LOADING_MODE_CODES,
  SERVICE_SCOPE_CODES,
  TRADE_TERM_CODES,
  type CountryCode,
  type LoadingMode,
  type ScenarioSelection,
  type ServiceScope,
  type TradeTerm
} from './types';

export const PROGRESS_STORAGE_KEY = 'gv-fcl-progress-v1';

export interface ScenarioStoreState extends ScenarioSelection {
  stepId: string | null;
  onlyCountrySpecific: boolean;
  completedDocs: Record<string, boolean>;
  preferLite: boolean;
  voiceEnabled: boolean;
  ready: boolean;
  isPlaying: boolean;
  replayNonce: number;
}

interface InitialHydration {
  selection: ScenarioSelection;
  stepId: string | null;
  completedDocs?: Record<string, boolean>;
  preferLite?: boolean;
  voiceEnabled?: boolean;
  onlyCountrySpecific?: boolean;
}

interface ScenarioStoreActions {
  hydrate: (payload: InitialHydration) => void;
  applyExternalSelection: (selection: ScenarioSelection, stepId: string | null) => void;
  setSelection: (patch: Partial<ScenarioSelection>) => void;
  setStepId: (stepId: string) => void;
  goToAdjacentStep: (direction: -1 | 1) => void;
  setOnlyCountrySpecific: (value: boolean) => void;
  setPlaying: (value: boolean) => void;
  togglePlaying: () => void;
  replayCurrentStep: () => void;
  setPreferLite: (value: boolean) => void;
  setVoiceEnabled: (value: boolean) => void;
  toggleDocument: (key: string) => void;
  clearDocumentsForScenario: (scenarioId: string) => void;
}

export type ScenarioStore = ScenarioStoreState & ScenarioStoreActions;

function firstVisibleStepId(selection: ScenarioSelection, onlyCountrySpecific: boolean): string | null {
  const scenario = getScenario(selection);
  const visible = getVisibleSteps(scenario, onlyCountrySpecific);
  return visible[0]?.id ?? null;
}

function resolveStepForSelection(
  currentSelection: ScenarioSelection,
  currentStepId: string | null,
  onlyCountrySpecific: boolean,
  nextSelection: ScenarioSelection
): string | null {
  const currentScenario = getScenario(currentSelection);
  const nextScenario = getScenario(nextSelection);
  const currentVisible = getVisibleSteps(currentScenario, onlyCountrySpecific);
  const nextVisible = getVisibleSteps(nextScenario, onlyCountrySpecific);

  if (onlyCountrySpecific) {
    return nextVisible[0]?.id ?? nextScenario.steps[0]?.id ?? null;
  }

  const currentStep = currentVisible.find((step) => step.id === currentStepId) ?? currentVisible[0];
  if (currentStep) {
    const byPhase = nextScenario.steps.find((step) => step.phase === currentStep.phase);
    if (byPhase) return byPhase.id;
    const currentIndex = currentVisible.findIndex((step) => step.id === currentStep.id);
    const clamped = Math.max(0, Math.min(currentIndex, nextScenario.steps.length - 1));
    return nextScenario.steps[clamped]?.id ?? nextScenario.steps[0]?.id ?? null;
  }

  return nextScenario.steps[0]?.id ?? null;
}

export const useScenarioStore = create<ScenarioStore>()((set, get) => ({
  ...SCENARIO_DEFAULTS,
  stepId: null,
  onlyCountrySpecific: false,
  completedDocs: {},
  preferLite: false,
  voiceEnabled: true,
  ready: false,
  isPlaying: false,
  replayNonce: 0,

  hydrate: ({ selection, stepId, completedDocs, preferLite, voiceEnabled, onlyCountrySpecific }) => {
    const nextOnly = Boolean(onlyCountrySpecific);
    const scenario = getScenario(selection);
    const visible = getVisibleSteps(scenario, nextOnly);
    const resolvedStep = visible.find((step) => step.id === stepId) ?? visible[0] ?? null;
    set({
      ...selection,
      stepId: resolvedStep?.id ?? null,
      onlyCountrySpecific: nextOnly,
      completedDocs: completedDocs ?? get().completedDocs,
      preferLite: preferLite ?? get().preferLite,
      voiceEnabled: voiceEnabled ?? get().voiceEnabled,
      ready: true,
      isPlaying: false
    });
  },

  applyExternalSelection: (selection, stepId) => {
    const state = get();
    const resolvedStep = resolveStepForSelection(
      { country: state.country, tradeTerm: state.tradeTerm, serviceScope: state.serviceScope, loadingMode: state.loadingMode },
      stepId,
      state.onlyCountrySpecific,
      selection
    );
    set({ ...selection, stepId: resolvedStep });
  },

  setSelection: (patch) => {
    const state = get();
    const nextSelection: ScenarioSelection = {
      country: (patch.country ?? state.country) as CountryCode,
      tradeTerm: (patch.tradeTerm ?? state.tradeTerm) as TradeTerm,
      serviceScope: (patch.serviceScope ?? state.serviceScope) as ServiceScope,
      loadingMode: (patch.loadingMode ?? state.loadingMode) as LoadingMode
    };

    const unchanged =
      nextSelection.country === state.country &&
      nextSelection.tradeTerm === state.tradeTerm &&
      nextSelection.serviceScope === state.serviceScope &&
      nextSelection.loadingMode === state.loadingMode;
    if (unchanged) return;

    const currentSelection: ScenarioSelection = {
      country: state.country,
      tradeTerm: state.tradeTerm,
      serviceScope: state.serviceScope,
      loadingMode: state.loadingMode
    };
    const nextStepId = resolveStepForSelection(currentSelection, state.stepId, state.onlyCountrySpecific, nextSelection);
    set({ ...nextSelection, stepId: nextStepId });
  },

  setStepId: (stepId) => {
    const state = get();
    if (state.stepId === stepId) return;
    const scenario = getScenario({
      country: state.country,
      tradeTerm: state.tradeTerm,
      serviceScope: state.serviceScope,
      loadingMode: state.loadingMode
    });
    const visible = getVisibleSteps(scenario, state.onlyCountrySpecific);
    if (!visible.some((step) => step.id === stepId)) return;
    set({ stepId });
  },

  goToAdjacentStep: (direction) => {
    const state = get();
    const scenario = getScenario({
      country: state.country,
      tradeTerm: state.tradeTerm,
      serviceScope: state.serviceScope,
      loadingMode: state.loadingMode
    });
    const visible = getVisibleSteps(scenario, state.onlyCountrySpecific);
    const index = Math.max(0, visible.findIndex((step) => step.id === state.stepId));
    const nextIndex = Math.max(0, Math.min(visible.length - 1, index + direction));
    const nextStep = visible[nextIndex];
    if (nextStep && nextStep.id !== state.stepId) {
      set({ stepId: nextStep.id });
    }
  },

  setOnlyCountrySpecific: (value) => {
    const state = get();
    if (state.onlyCountrySpecific === value) return;
    const scenario = getScenario({
      country: state.country,
      tradeTerm: state.tradeTerm,
      serviceScope: state.serviceScope,
      loadingMode: state.loadingMode
    });
    if (value) {
      const twistStep = scenario.steps.find((step) => step.isCountryTwist) ?? scenario.steps[0];
      set({ onlyCountrySpecific: true, stepId: twistStep?.id ?? state.stepId });
    } else {
      const stillValid = scenario.steps.some((step) => step.id === state.stepId);
      set({
        onlyCountrySpecific: false,
        stepId: stillValid ? state.stepId : scenario.steps[0]?.id ?? null
      });
    }
  },

  setPlaying: (value) => set({ isPlaying: value }),
  togglePlaying: () => set((state) => ({ isPlaying: !state.isPlaying })),
  replayCurrentStep: () => set((state) => ({ replayNonce: state.replayNonce + 1, isPlaying: true })),
  setPreferLite: (value) => set({ preferLite: value }),
  setVoiceEnabled: (value) => set({ voiceEnabled: value }),

  toggleDocument: (key) =>
    set((state) => ({
      completedDocs: { ...state.completedDocs, [key]: !state.completedDocs[key] }
    })),

  clearDocumentsForScenario: (scenarioId) =>
    set((state) => {
      const nextDocs: Record<string, boolean> = {};
      const prefix = `${scenarioId}::`;
      Object.entries(state.completedDocs).forEach(([key, value]) => {
        if (!key.startsWith(prefix)) nextDocs[key] = value;
      });
      return { completedDocs: nextDocs };
    })
}));

/* -------------------------------------------------------------------------- */
/* Local progress persistence                                                 */
/* -------------------------------------------------------------------------- */

export interface StoredProgress {
  selection: ScenarioSelection;
  stepId: string | null;
  completedDocs: Record<string, boolean>;
  preferLite: boolean;
  voiceEnabled: boolean;
}

function isCountry(value: unknown): value is CountryCode {
  return typeof value === 'string' && (COUNTRY_CODES as readonly string[]).includes(value);
}
function isTerm(value: unknown): value is TradeTerm {
  return typeof value === 'string' && (TRADE_TERM_CODES as readonly string[]).includes(value);
}
function isScope(value: unknown): value is ServiceScope {
  return typeof value === 'string' && (SERVICE_SCOPE_CODES as readonly string[]).includes(value);
}
function isLoading(value: unknown): value is LoadingMode {
  return typeof value === 'string' && (LOADING_MODE_CODES as readonly string[]).includes(value);
}

function readCompletedDocs(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== 'object') return {};
  const entries = Object.entries(value as Record<string, unknown>).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean');
  return Object.fromEntries(entries);
}

export function loadStoredProgress(): StoredProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const data = parsed as Record<string, unknown>;
    const selectionSource = (data.selection && typeof data.selection === 'object' ? data.selection : data) as Record<string, unknown>;
    const country = isCountry(selectionSource.country) ? selectionSource.country : null;
    const tradeTerm = isTerm(selectionSource.tradeTerm) ? selectionSource.tradeTerm : null;
    const serviceScope = isScope(selectionSource.serviceScope) ? selectionSource.serviceScope : null;
    const loadingMode = isLoading(selectionSource.loadingMode) ? selectionSource.loadingMode : null;
    if (!country || !tradeTerm || !serviceScope || !loadingMode) return null;
    const selection: ScenarioSelection = { country, tradeTerm, serviceScope, loadingMode };
    const scenario = getScenario(selection);
    const rawStep = typeof data.stepId === 'string' ? data.stepId : null;
    const stepId = rawStep && scenario.steps.some((step) => step.id === rawStep) ? rawStep : scenario.steps[0]?.id ?? null;
    return {
      selection,
      stepId,
      completedDocs: readCompletedDocs(data.completedDocs),
      preferLite: data.preferLite === true,
      voiceEnabled: data.voiceEnabled !== false
    };
  } catch {
    return null;
  }
}

export function saveStoredProgress(state: Pick<ScenarioStoreState, 'country' | 'tradeTerm' | 'serviceScope' | 'loadingMode' | 'stepId' | 'completedDocs' | 'preferLite' | 'voiceEnabled'>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      version: 1,
      selection: {
        country: state.country,
        tradeTerm: state.tradeTerm,
        serviceScope: state.serviceScope,
        loadingMode: state.loadingMode
      },
      stepId: state.stepId,
      completedDocs: state.completedDocs,
      preferLite: state.preferLite,
      voiceEnabled: state.voiceEnabled
    };
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be blocked in private mode. The live page keeps working without it.
  }
}

export type { DocumentId } from './types';
