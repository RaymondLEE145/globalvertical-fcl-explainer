export const COUNTRY_CODES = ['CA', 'US', 'AU'] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

export const TRADE_TERM_CODES = ['EXW', 'FOB', 'CIF'] as const;
export type TradeTerm = (typeof TRADE_TERM_CODES)[number];

export const SERVICE_SCOPE_CODES = ['DAP', 'DDP'] as const;
export type ServiceScope = (typeof SERVICE_SCOPE_CODES)[number];

export const LOADING_MODE_CODES = ['consolidation', 'factory'] as const;
export type LoadingMode = (typeof LOADING_MODE_CODES)[number];

export type Role =
  | 'Seller'
  | 'GlobalVertical'
  | 'Buyer'
  | 'Carrier'
  | 'Customs authority'
  | 'Biosecurity authority'
  | 'Terminal'
  | 'Warehouse'
  | 'Trucker';

export const DOCUMENT_IDS = [
  'commercial-invoice',
  'packing-list',
  'bill-of-lading',
  'certificate-of-origin',
  'isf-filing',
  'carm-authorization',
  'bn15',
  'bicon-assessment',
  'ispm15-declaration',
  'customs-entry',
  'delivery-order',
  'export-declaration',
  'marine-insurance-certificate',
  'warehouse-receipt'
] as const;
export type DocumentId = (typeof DOCUMENT_IDS)[number];

export type Phase =
  | 'origin-intake'
  | 'origin-check'
  | 'origin-plan'
  | 'booking'
  | 'empty-container'
  | 'container-loading'
  | 'seal-lock'
  | 'container-return'
  | 'export-customs'
  | 'port-gate'
  | 'isf-deadline'
  | 'vessel-loading'
  | 'ocean-transit'
  | 'carm-authorization'
  | 'import-clearance'
  | 'biosecurity'
  | 'final-delivery';

export type AnimationKey =
  | 'pallets-arrive'
  | 'receipt-scan'
  | 'space-plan'
  | 'booking-confirm'
  | 'empty-truck'
  | 'container-load'
  | 'factory-lift'
  | 'yard-return'
  | 'seal-lock'
  | 'customs-file'
  | 'port-gate'
  | 'isf-clock'
  | 'crane-lift'
  | 'ocean-sail'
  | 'carm-auth'
  | 'import-clear'
  | 'biosecurity-check'
  | 'final-delivery';

export type ThreeSceneKey =
  | 'origin-warehouse'
  | 'receipt-check'
  | 'consolidation-plan'
  | 'container-loading'
  | 'seal-lock'
  | 'factory-booking'
  | 'empty-container'
  | 'factory-loading'
  | 'container-return'
  | 'export-customs'
  | 'port-gate'
  | 'isf-deadline'
  | 'vessel-loading'
  | 'ocean-transit'
  | 'carm-portal'
  | 'import-buyer'
  | 'import-gv'
  | 'biosecurity'
  | 'final-delivery';

export interface RoleHandoff {
  from: Role;
  to: Role;
  note: string;
}

export interface ScenarioStep {
  id: string;
  order: number;
  phase: Phase;
  title: string;
  plainEnglish: string;
  whyItMatters: string;
  whoActs: Role[];
  gvAction: string;
  customerAction: string;
  documents: DocumentId[];
  riskIfMissed: string;
  countrySpecific: string;
  countryTag: string;
  animationKey: AnimationKey;
  threeSceneKey: ThreeSceneKey;
  durationSec: number;
  roleHandoff: RoleHandoff;
  milestone: boolean;
  /** Drop a real MP4 here later; the gallery never loads it until NEXT_PUBLIC_USE_STEP_VIDEOS=true. */
  videoSrc?: string;
  isCountryTwist?: boolean;
  /** Concise spoken script for the audio-visual explainer; falls back to the plain-English explanation. */
  voiceLine?: string;
}

export interface CountryNote {
  id: string;
  title: string;
  body: string;
  tag: string;
  tone: 'info' | 'warning' | 'action';
}

export interface Scenario {
  id: string;
  country: CountryCode;
  tradeTerm: TradeTerm;
  serviceScope: ServiceScope;
  loadingMode: LoadingMode;
  title: string;
  subtitle: string;
  heroSummary: string;
  steps: ScenarioStep[];
  countryNotes: CountryNote[];
}

export type ScenarioKey = `${CountryCode}-${TradeTerm}-${ServiceScope}-${LoadingMode}`;

export interface ScenarioSelection {
  country: CountryCode;
  tradeTerm: TradeTerm;
  serviceScope: ServiceScope;
  loadingMode: LoadingMode;
}

export interface CountryInfo {
  code: CountryCode;
  name: string;
  shortName: string;
  adjective: string;
  destinationPort: string;
  portCode: string;
  customsShort: string;
  customsAuthority: string;
  customsName: string;
  biosecurityAuthority?: string;
  borderProgram: string;
  currency: string;
  currencyCode: string;
  transitDays: string;
  deliveryExample: string;
  mapHint: string;
  accent: string;
  accentSoft: string;
  flagLabel: string;
}

export interface TradeTermInfo {
  code: TradeTerm;
  name: string;
  shortDescriptor: string;
  pickerDescription: string;
  handoffMoment: string;
  handoffTitle: string;
  boundaryCopy: string;
  gvRole: string;
  buyerRole: string;
  riskLine: string;
  bestFor: string;
}

export interface ServiceScopeInfo {
  code: ServiceScope;
  name: string;
  shortDescriptor: string;
  pickerDescription: string;
  handoffTitle: string;
  boundaryCopy: string;
  gvRole: string;
  buyerRole: string;
}

export interface LoadingModeInfo {
  code: LoadingMode;
  name: string;
  shortLabel: string;
  chipLabel: string;
  pickerDescription: string;
  dockLabel: string;
  summary: string;
}

export interface ResponsibilityRanges {
  sellerEnd: number;
  gvEnd: number;
  seller: [number, number];
  gv: [number, number];
  buyer: [number, number];
}

export type ThreeQuality = 'high' | 'medium';

export interface SceneVisualProps {
  scenario: Scenario;
  step: ScenarioStep;
  playing: boolean;
  reducedMotion?: boolean;
}
