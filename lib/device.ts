'use client';

import { useEffect, useState } from 'react';
import type { ThreeQuality } from './types';

export type LiteReason = 'none' | 'reduced-motion' | 'no-webgl' | 'save-data' | 'slow-network' | 'low-end';

export interface DeviceCapabilities {
  ready: boolean;
  webgl: boolean;
  autoLite: boolean;
  liteReason: LiteReason;
  reducedMotion: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  quality: ThreeQuality;
  cores: number | null;
  memoryGb: number | null;
}

export const INITIAL_CAPABILITIES: DeviceCapabilities = {
  ready: false,
  webgl: false,
  autoLite: true,
  liteReason: 'none',
  reducedMotion: false,
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  quality: 'high',
  cores: null,
  memoryGb: null
};

let webglSupportCache: boolean | null = null;

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
};

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
};

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  if (webglSupportCache !== null) return webglSupportCache;

  try {
    const canvas = document.createElement('canvas');
    const context =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!context) {
      webglSupportCache = false;
      return false;
    }
    const loseContext = context.getExtension('WEBGL_lose_context');
    loseContext?.loseContext();
    webglSupportCache = true;
    return true;
  } catch {
    webglSupportCache = false;
    return false;
  }
}

export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') return INITIAL_CAPABILITIES;

  const nav = navigator as NavigatorWithHints;
  const width = window.innerWidth;
  const coarse = typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)').matches : false;
  const touchCapable = coarse || 'ontouchstart' in window;
  const isMobile = width < 768 && touchCapable;
  const isTablet = width >= 768 && width < 1200 && touchCapable;
  const isDesktop = !isMobile && !isTablet;

  const reducedMotion =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  const prefersReducedData =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-data: reduce)').matches : false;

  const webgl = detectWebGLSupport();
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null;
  const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const connection = nav.connection;
  const saveData = Boolean(connection?.saveData) || prefersReducedData;
  const effectiveType = connection?.effectiveType ?? '';
  const downlink = typeof connection?.downlink === 'number' ? connection.downlink : null;
  const slowNetwork =
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    (downlink !== null && downlink > 0 && downlink < 0.7);
  const isAndroid = /Android/i.test(nav.userAgent || '');
  const lowEnd =
    (isAndroid && ((cores !== null && cores <= 4) || (memoryGb !== null && memoryGb <= 2))) ||
    (isMobile && memoryGb !== null && memoryGb <= 1) ||
    (isMobile && cores !== null && cores <= 2);

  let liteReason: LiteReason = 'none';
  if (reducedMotion) liteReason = 'reduced-motion';
  else if (!webgl) liteReason = 'no-webgl';
  else if (saveData) liteReason = 'save-data';
  else if (slowNetwork) liteReason = 'slow-network';
  else if (lowEnd) liteReason = 'low-end';

  const autoLite = liteReason !== 'none';
  const quality: ThreeQuality = isMobile ? 'medium' : 'high';

  return {
    ready: true,
    webgl,
    autoLite,
    liteReason,
    reducedMotion,
    isMobile,
    isTablet,
    isDesktop,
    quality,
    cores,
    memoryGb
  };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(INITIAL_CAPABILITIES);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        setCapabilities(detectDeviceCapabilities());
      });
    };

    update();

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dataQuery = window.matchMedia('(prefers-reduced-data: reduce)');
    const onMotionChange = () => update();
    const onResize = () => update();
    const onVisibility = () => {
      if (!document.hidden) update();
    };

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
      dataQuery.addEventListener('change', onMotionChange);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.cancelAnimationFrame(frame);
      if (typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', onMotionChange);
        dataQuery.removeEventListener('change', onMotionChange);
      }
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return capabilities;
}

export function describeLiteReason(reason: LiteReason): string {
  switch (reason) {
    case 'reduced-motion':
      return 'Lite animation is on because reduced motion is requested on this device.';
    case 'no-webgl':
      return 'Lite animation is on because WebGL is not available on this device.';
    case 'save-data':
      return 'Lite animation is on to respect data-saving settings.';
    case 'slow-network':
      return 'Lite animation is on because the network is currently slow.';
    case 'low-end':
      return 'Lite animation is on to keep this lower-powered device cool and responsive.';
    default:
      return 'Enhanced 3D is available on this device.';
  }
}
