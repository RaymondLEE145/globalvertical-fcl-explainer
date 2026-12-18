import type {
  CountryCode,
  LoadingMode,
  Scenario,
  ScenarioStep,
  ServiceScope,
  ThreeQuality,
  ThreeSceneKey
} from './types';

export type SceneZone = 'origin' | 'factory' | 'container' | 'port' | 'ship' | 'customs' | 'destination';

export interface SceneMeta {
  key: ThreeSceneKey;
  zone: SceneZone;
  label: string;
  focus: [number, number, number];
  routeIndex: number;
  isTwist?: boolean;
}

export const SCENE_PALETTE = {
  navy: '#0B2238',
  navyMid: '#163B5A',
  navyLight: '#285A7A',
  teal: '#0C8475',
  tealBright: '#13A693',
  tealSoft: '#BFE5DC',
  warmWhite: '#FBFAF6',
  stone: '#E9E4D8',
  concrete: '#DDE4E0',
  water: '#C9E4E6',
  waterDeep: '#9CCDD2',
  amber: '#C87816',
  amberSoft: '#F6D29B',
  coral: '#D56843',
  ink: '#102336',
  white: '#FFFFFF'
} as const;

export const SCENE_META: Record<ThreeSceneKey, SceneMeta> = {
  'origin-warehouse': {
    key: 'origin-warehouse',
    zone: 'origin',
    label: 'GlobalVertical China warehouse',
    focus: [-9.0, 1.15, -0.8],
    routeIndex: 1
  },
  'receipt-check': {
    key: 'receipt-check',
    zone: 'origin',
    label: 'Receipt check at the China warehouse',
    focus: [-9.0, 1.15, -0.8],
    routeIndex: 1
  },
  'consolidation-plan': {
    key: 'consolidation-plan',
    zone: 'origin',
    label: 'Consolidation planning and space allocation',
    focus: [-8.4, 1.15, 0.1],
    routeIndex: 1
  },
  'container-loading': {
    key: 'container-loading',
    zone: 'container',
    label: 'Container loading at the GV warehouse',
    focus: [-5.0, 0.95, 0.6],
    routeIndex: 2
  },
  'seal-lock': {
    key: 'seal-lock',
    zone: 'container',
    label: 'Seal verification and container identity lock',
    focus: [-5.0, 0.95, 0.6],
    routeIndex: 2
  },
  'factory-booking': {
    key: 'factory-booking',
    zone: 'factory',
    label: 'Supplier factory · booking and empty container release',
    focus: [-12.8, 1.05, -0.7],
    routeIndex: 0
  },
  'empty-container': {
    key: 'empty-container',
    zone: 'factory',
    label: 'Empty container trucked to the factory',
    focus: [-12.6, 1.05, 0.2],
    routeIndex: 0
  },
  'factory-loading': {
    key: 'factory-loading',
    zone: 'factory',
    label: 'Factory loading under GlobalVertical supervision',
    focus: [-12.4, 1.05, -0.3],
    routeIndex: 0
  },
  'container-return': {
    key: 'container-return',
    zone: 'container',
    label: 'Sealed container returns to port',
    focus: [-5.2, 0.95, 0.6],
    routeIndex: 2
  },
  'export-customs': {
    key: 'export-customs',
    zone: 'port',
    label: 'China export customs and port gate',
    focus: [-1.7, 1.2, 0.0],
    routeIndex: 3
  },
  'port-gate': {
    key: 'port-gate',
    zone: 'port',
    label: 'Port gate-in and vessel booking',
    focus: [-1.7, 1.2, 0.0],
    routeIndex: 3
  },
  'isf-deadline': {
    key: 'isf-deadline',
    zone: 'port',
    label: 'U.S. CBP · ISF 10+2 deadline',
    focus: [-1.5, 1.6, 0.0],
    routeIndex: 3,
    isTwist: true
  },
  'vessel-loading': {
    key: 'vessel-loading',
    zone: 'ship',
    label: 'Vessel loading at the wharf',
    focus: [0.9, 1.55, 0.0],
    routeIndex: 4
  },
  'ocean-transit': {
    key: 'ocean-transit',
    zone: 'ship',
    label: 'Ocean transit and arrival notice',
    focus: [2.8, 1.45, 0.0],
    routeIndex: 4
  },
  'carm-portal': {
    key: 'carm-portal',
    zone: 'customs',
    label: 'CARM Client Portal and CBSA release',
    focus: [7.0, 1.45, 0.0],
    routeIndex: 5,
    isTwist: true
  },
  'import-buyer': {
    key: 'import-buyer',
    zone: 'customs',
    label: 'Import clearance handled by Buyer',
    focus: [7.0, 1.45, 0.0],
    routeIndex: 5
  },
  'import-gv': {
    key: 'import-gv',
    zone: 'customs',
    label: 'Import clearance handled by GlobalVertical',
    focus: [7.0, 1.45, 0.0],
    routeIndex: 5
  },
  biosecurity: {
    key: 'biosecurity',
    zone: 'customs',
    label: 'DAFF biosecurity clearance',
    focus: [7.0, 1.45, 0.0],
    routeIndex: 5,
    isTwist: true
  },
  'final-delivery': {
    key: 'final-delivery',
    zone: 'destination',
    label: 'Final-mile delivery and proof of delivery',
    focus: [10.7, 1.15, 0.0],
    routeIndex: 6
  }
};

export const SCENE_ROUTE: Array<[number, number, number]> = [
  [-13.4, 0.16, 2.85],
  [-9.1, 0.16, 2.85],
  [-5.2, 0.16, 2.85],
  [-1.5, 0.16, 2.85],
  [3.0, 0.16, 2.85],
  [7.0, 0.16, 2.85],
  [11.2, 0.16, 2.85]
];

export interface CountryMapShape {
  /** Polygons in a -1..1 map space. x runs west to east, y runs north to south. */
  shapes: Array<Array<[number, number]>>;
  marker: [number, number];
}

export const COUNTRY_MAP_SHAPES: Record<CountryCode, CountryMapShape> = {
  CA: {
    marker: [0.12, 0.0],
    shapes: [
      [
        [-0.94, -0.42],
        [-0.62, -0.78],
        [-0.22, -0.68],
        [0.2, -0.86],
        [0.74, -0.58],
        [0.92, -0.2],
        [0.68, 0.06],
        [0.76, 0.48],
        [0.38, 0.72],
        [0.04, 0.42],
        [-0.36, 0.68],
        [-0.64, 0.3],
        [-0.94, 0.08]
      ],
      [
        [-0.2, -0.92],
        [-0.02, -0.98],
        [0.04, -0.8],
        [-0.14, -0.74]
      ],
      [
        [0.28, -0.42],
        [0.46, -0.5],
        [0.42, -0.28]
      ]
    ]
  },
  US: {
    marker: [0.22, 0.06],
    shapes: [
      [
        [-0.96, -0.48],
        [-0.5, -0.8],
        [0.12, -0.7],
        [0.82, -0.56],
        [0.96, -0.14],
        [0.58, 0.06],
        [0.68, 0.66],
        [0.42, 0.78],
        [0.16, 0.28],
        [-0.12, 0.16],
        [-0.48, 0.44],
        [-0.74, 0.08],
        [-0.96, -0.06]
      ],
      [
        [-0.88, -0.72],
        [-0.58, -0.9],
        [-0.42, -0.66],
        [-0.68, -0.52]
      ]
    ]
  },
  AU: {
    marker: [0.2, 0.08],
    shapes: [
      [
        [-0.78, -0.52],
        [-0.12, -0.82],
        [0.62, -0.58],
        [0.86, -0.04],
        [0.56, 0.46],
        [0.14, 0.64],
        [-0.34, 0.44],
        [-0.7, 0.08]
      ],
      [
        [0.04, 0.72],
        [0.22, 0.68],
        [0.2, 0.88],
        [0.06, 0.88]
      ]
    ]
  }
};

const ZONE_CAMERA_OFFSET: Record<SceneZone, [number, number, number]> = {
  origin: [5.6, 8.9, 14.2],
  factory: [5.4, 8.6, 13.6],
  container: [5.8, 8.7, 13.6],
  port: [6.0, 8.9, 14.2],
  ship: [6.6, 8.6, 14.6],
  customs: [6.2, 8.3, 13.5],
  destination: [6.2, 8.2, 13.4]
};

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export function getCameraPreset(key: ThreeSceneKey, aspect = 16 / 9): CameraPreset {
  const meta = SCENE_META[key];
  const offset = ZONE_CAMERA_OFFSET[meta.zone];
  const distanceFactor = aspect < 1.2 ? 1.22 : aspect < 1.55 ? 1.12 : 1;
  return {
    position: [
      meta.focus[0] + offset[0] * distanceFactor,
      offset[1] * distanceFactor,
      offset[2] * distanceFactor
    ],
    target: [meta.focus[0], meta.focus[1], meta.focus[2]],
    fov: 36
  };
}

export interface ContainerIdentity {
  containerNumber: string;
  sealNumber: string;
  sealed: boolean;
}

const ISO_LETTER_VALUES: Record<string, number> = {
  A: 10,
  B: 12,
  C: 13,
  D: 14,
  E: 15,
  F: 16,
  G: 17,
  H: 18,
  I: 19,
  J: 20,
  K: 21,
  L: 23,
  M: 24,
  N: 25,
  O: 26,
  P: 27,
  Q: 28,
  R: 29,
  S: 30,
  T: 31,
  U: 32,
  V: 34,
  W: 35,
  X: 36,
  Y: 37,
  Z: 38
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function computeIsoCheckDigit(ownerCode: string, serial: string): number {
  const characters = `${ownerCode}${serial}`.toUpperCase();
  let sum = 0;
  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index];
    const value = /[0-9]/.test(character) ? Number(character) : ISO_LETTER_VALUES[character] ?? 0;
    sum += value * Math.pow(2, index);
  }
  const remainder = sum % 11;
  return remainder === 10 ? 0 : remainder;
}

export function getContainerIdentity(scenario: Pick<Scenario, 'id'>, step?: Pick<ScenarioStep, 'phase'>): ContainerIdentity {
  const hash = hashString(scenario.id);
  const serial = String(100000 + (hash % 900000));
  const ownerCode = 'GVSU';
  const checkDigit = computeIsoCheckDigit(ownerCode, serial);
  const sealDigits = String(100000 + ((hash >>> 3) % 900000));
  const sealed =
    step === undefined
      ? true
      : !['origin-intake', 'origin-check', 'origin-plan', 'booking', 'empty-container', 'container-loading'].includes(step.phase);
  return {
    containerNumber: `${ownerCode} ${serial} ${checkDigit}`,
    sealNumber: `GVS-${sealDigits}`,
    sealed
  };
}

export interface SceneContextLabel {
  origin: string;
  destination: string;
  scene: string;
  twist: boolean;
}

export function getSceneLabel(
  step: ScenarioStep,
  scenario: Pick<Scenario, 'country' | 'loadingMode' | 'serviceScope' | 'id'>,
  countryName: string
): SceneContextLabel {
  const meta = SCENE_META[step.threeSceneKey];
  let scene = meta.label;
  if (step.threeSceneKey === 'origin-warehouse' || step.threeSceneKey === 'receipt-check' || step.threeSceneKey === 'consolidation-plan') {
    scene = scenario.loadingMode === 'factory' ? meta.label : meta.label;
  }
  if (step.threeSceneKey === 'final-delivery') scene = `Final delivery in ${countryName}`;
  if (step.threeSceneKey === 'ocean-transit') scene = `Ocean transit to ${countryName}`;
  if (step.threeSceneKey === 'import-buyer') scene = 'Import clearance · Buyer';
  if (step.threeSceneKey === 'import-gv') scene = 'Import clearance · GlobalVertical';
  return {
    origin: scenario.loadingMode === 'factory' ? 'China · supplier factory' : 'China · GV warehouse',
    destination: countryName,
    scene,
    twist: Boolean(meta.isTwist)
  };
}

export interface QualitySettings {
  dpr: [number, number];
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  maxPixelRatio: number;
  targetFps: number;
}

export function getQualitySettings(quality: ThreeQuality): QualitySettings {
  if (quality === 'high') {
    return {
      dpr: [1, 2],
      antialias: true,
      shadows: true,
      shadowMapSize: 1024,
      maxPixelRatio: 2,
      targetFps: 60
    };
  }
  return {
    dpr: [1, 1.5],
    antialias: false,
    shadows: false,
    shadowMapSize: 512,
    maxPixelRatio: 2,
    targetFps: 45
  };
}

export function getLoadingModeLabel(mode: LoadingMode): string {
  return mode === 'consolidation' ? 'Consolidation at GlobalVertical China Warehouse' : 'Factory Loading';
}

export function getScopeLabel(scope: ServiceScope): string {
  return scope === 'DAP' ? 'DAP' : 'DDP';
}

export function getCountryAccent(code: CountryCode): string {
  if (code === 'CA') return '#C94E5E';
  if (code === 'US') return '#2E5EA7';
  return '#B8740F';
}
