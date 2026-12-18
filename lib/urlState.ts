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

export const QUERY_KEYS = {
  country: 'country',
  tradeTerm: 'term',
  serviceScope: 'service',
  loadingMode: 'loading',
  step: 'step'
} as const;

export interface ParsedUrlState {
  selection: ScenarioSelection;
  stepId: string | null;
  hasScenarioParams: boolean;
  hasStepParam: boolean;
}

function isCountryCode(value: string | null): value is CountryCode {
  return value !== null && (COUNTRY_CODES as readonly string[]).includes(value);
}

function isTradeTerm(value: string | null): value is TradeTerm {
  return value !== null && (TRADE_TERM_CODES as readonly string[]).includes(value);
}

function isServiceScope(value: string | null): value is ServiceScope {
  return value !== null && (SERVICE_SCOPE_CODES as readonly string[]).includes(value);
}

function isLoadingMode(value: string | null): value is LoadingMode {
  return value !== null && (LOADING_MODE_CODES as readonly string[]).includes(value);
}

export function parseUrlState(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);
  const rawCountry = params.get(QUERY_KEYS.country);
  const rawTerm = params.get(QUERY_KEYS.tradeTerm);
  const rawScope = params.get(QUERY_KEYS.serviceScope);
  const rawLoading = params.get(QUERY_KEYS.loadingMode);
  const rawStep = params.get(QUERY_KEYS.step);

  const selection: ScenarioSelection = {
    country: isCountryCode(rawCountry) ? rawCountry : SCENARIO_DEFAULTS.country,
    tradeTerm: isTradeTerm(rawTerm) ? rawTerm : SCENARIO_DEFAULTS.tradeTerm,
    serviceScope: isServiceScope(rawScope) ? rawScope : SCENARIO_DEFAULTS.serviceScope,
    loadingMode: isLoadingMode(rawLoading) ? rawLoading : SCENARIO_DEFAULTS.loadingMode
  };

  const hasScenarioParams = [rawCountry, rawTerm, rawScope, rawLoading].some((value) => value !== null);
  const hasStepParam = rawStep !== null;
  const scenario = getScenario(selection);
  const stepId = rawStep && scenario.steps.some((step) => step.id === rawStep) ? rawStep : null;

  return { selection, stepId, hasScenarioParams, hasStepParam };
}

export function buildScenarioQuery(state: {
  country: CountryCode;
  tradeTerm: TradeTerm;
  serviceScope: ServiceScope;
  loadingMode: LoadingMode;
  stepId: string | null;
}): string {
  const params = new URLSearchParams();
  params.set(QUERY_KEYS.country, state.country);
  params.set(QUERY_KEYS.tradeTerm, state.tradeTerm);
  params.set(QUERY_KEYS.serviceScope, state.serviceScope);
  params.set(QUERY_KEYS.loadingMode, state.loadingMode);
  if (state.stepId) params.set(QUERY_KEYS.step, state.stepId);
  return params.toString();
}

export function buildScenarioPath(state: {
  country: CountryCode;
  tradeTerm: TradeTerm;
  serviceScope: ServiceScope;
  loadingMode: LoadingMode;
  stepId: string | null;
  onlyCountrySpecific?: boolean;
}): string {
  const params = new URLSearchParams();
  params.set(QUERY_KEYS.country, state.country);
  params.set(QUERY_KEYS.tradeTerm, state.tradeTerm);
  params.set(QUERY_KEYS.serviceScope, state.serviceScope);
  params.set(QUERY_KEYS.loadingMode, state.loadingMode);

  const scenario = getScenario(state);
  const visible = getVisibleSteps(scenario, Boolean(state.onlyCountrySpecific));
  const validStep = state.stepId && visible.some((step) => step.id === state.stepId) ? state.stepId : validFirstStepForMode(scenario, Boolean(state.onlyCountrySpecific), state.stepId);
  if (validStep) params.set(QUERY_KEYS.step, validStep);
  return `?${params.toString()}`;
}

function validFirstStepForMode(
  scenario: ReturnType<typeof getScenario>,
  onlyCountrySpecific: boolean,
  requestedStep: string | null
): string | null {
  if (requestedStep && scenario.steps.some((step) => step.id === requestedStep)) return requestedStep;
  return onlyCountrySpecific ? scenario.steps.find((step) => step.isCountryTwist)?.id ?? scenario.steps[0]?.id ?? null : scenario.steps[0]?.id ?? null;
}

export function buildAbsoluteShareUrl(origin: string, pathname: string, state: Parameters<typeof buildScenarioPath>[0]): string {
  return `${origin.replace(/\/+$/, '')}${pathname}${buildScenarioPath(state)}`;
}
