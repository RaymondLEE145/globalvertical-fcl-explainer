'use client';

import {
  Component,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode
} from 'react';
import type { DeviceCapabilities } from '@/lib/device';
import type { SceneVisualProps } from '@/lib/types';
import type { ThreeSceneProps } from './ThreeScene';
import { ThreeFallback } from './ThreeFallback';

export type SceneMode = '3d' | 'lite';

interface WebGLGateProps extends SceneVisualProps {
  capabilities: DeviceCapabilities;
  preferLite: boolean;
  onModeChange?: (mode: SceneMode) => void;
}

interface SceneBoundaryProps {
  fallback: ReactNode;
  onError?: () => void;
  children: ReactNode;
}

interface SceneBoundaryState {
  failed: boolean;
}

class SceneBoundary extends Component<SceneBoundaryProps, SceneBoundaryState> {
  state: SceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export const WebGLGate = memo(function WebGLGate({
  scenario,
  step,
  playing,
  reducedMotion = false,
  capabilities,
  preferLite,
  onModeChange
}: WebGLGateProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [SceneComponent, setSceneComponent] = useState<ComponentType<ThreeSceneProps> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const wants3D = capabilities.ready && capabilities.webgl && !capabilities.autoLite && !preferLite && !loadFailed;
  const canRender3D = wants3D && SceneComponent !== null;
  const actualMode: SceneMode = canRender3D ? '3d' : 'lite';

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    if (!wants3D || !inView || SceneComponent) return;
    let cancelled = false;
    let timer = 0;
    let idleHandle: number | null = null;

    const startLoad = () => {
      import('./ThreeScene')
        .then((module) => {
          if (!cancelled) setSceneComponent(() => module.default);
        })
        .catch(() => {
          if (!cancelled) setLoadFailed(true);
        });
    };

    const win = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      timer = window.setTimeout(() => {
        idleHandle = win.requestIdleCallback ? win.requestIdleCallback(startLoad, { timeout: 1200 }) : null;
      }, 80);
    } else {
      timer = window.setTimeout(startLoad, 90);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (idleHandle !== null && win.cancelIdleCallback) win.cancelIdleCallback(idleHandle);
    };
  }, [wants3D, inView, SceneComponent]);

  useEffect(() => {
    onModeChange?.(actualMode);
  }, [actualMode, onModeChange]);

  const handleError = useCallback(() => {
    setLoadFailed(true);
  }, []);

  const active = inView && pageVisible;
  const fallback = (
    <ThreeFallback
      scenario={scenario}
      step={step}
      playing={playing}
      reducedMotion={reducedMotion}
    />
  );

  return (
    <div
      ref={containerRef}
      className="scene-gate"
      data-scene-mode={actualMode}
      data-scene-active={active ? 'true' : 'false'}
    >
      {canRender3D && SceneComponent ? (
        <SceneBoundary fallback={fallback} onError={handleError}>
          <SceneComponent
            scenario={scenario}
            step={step}
            playing={playing}
            reducedMotion={reducedMotion}
            active={active}
            quality={capabilities.quality}
          />
        </SceneBoundary>
      ) : (
        fallback
      )}
    </div>
  );
});
