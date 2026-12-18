'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react';
import { COUNTRIES } from '@/lib/countries';
import { buildNarration, pickNarrationVoice, speechSynthesisSupported } from '@/lib/narration';
import { getScenario, getVisibleSteps } from '@/lib/scenarios';
import { useScenarioStore } from '@/lib/store';
import { getContainerIdentity, getSceneLabel } from '@/lib/threeConfig';
import { useDeviceCapabilities } from '@/lib/device';
import { useScenarioView } from '@/lib/useScenarioView';
import { CountryFlag } from './CountryFlag';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  SpeakerIcon,
  SpeakerOffIcon,
  SparkIcon
} from './Icons';
import { WebGLGate, type SceneMode } from './WebGLGate';

interface ScenePlayerProps {
  onOpenDetails: () => void;
}

export function ScenePlayer({ onOpenDetails }: ScenePlayerProps) {
  const { scenario, allSteps, visibleSteps, currentStep, currentIndex, onlyCountrySpecific } = useScenarioView();
  const isPlaying = useScenarioStore((state) => state.isPlaying);
  const ready = useScenarioStore((state) => state.ready);
  const replayNonce = useScenarioStore((state) => state.replayNonce);
  const preferLite = useScenarioStore((state) => state.preferLite);
  const voiceEnabled = useScenarioStore((state) => state.voiceEnabled);
  const setPlaying = useScenarioStore((state) => state.setPlaying);
  const replayCurrentStep = useScenarioStore((state) => state.replayCurrentStep);
  const goToAdjacentStep = useScenarioStore((state) => state.goToAdjacentStep);
  const setPreferLite = useScenarioStore((state) => state.setPreferLite);
  const setStepId = useScenarioStore((state) => state.setStepId);
  const setVoiceEnabled = useScenarioStore((state) => state.setVoiceEnabled);

  const capabilities = useDeviceCapabilities();
  const [sceneMode, setSceneMode] = useState<SceneMode>('lite');
  const [captionsVisible, setCaptionsVisible] = useState(true);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [progress, setProgress] = useState(0);
  const [restartTick, setRestartTick] = useState(0);
  const progressRef = useRef(0);
  const narrationKeyRef = useRef('');

  const handleModeChange = useCallback((mode: SceneMode) => {
    setSceneMode(mode);
  }, []);

  const country = COUNTRIES[scenario.country];
  const sceneLabel = useMemo(
    () => getSceneLabel(currentStep, scenario, country.name),
    [currentStep, scenario, country.name]
  );
  const identity = useMemo(() => getContainerIdentity(scenario, currentStep), [scenario, currentStep]);
  const narration = useMemo(() => buildNarration(currentStep), [currentStep]);

  const voiceActive = voiceEnabled && speechAvailable && ready;
  const durationSec = voiceActive ? narration.durationSec : currentStep.durationSec;
  const atStart = currentIndex <= 0;
  const atEnd = currentIndex >= visibleSteps.length - 1;
  const canUse3D = capabilities.ready && capabilities.webgl && !capabilities.autoLite;
  const isSpeaking = isPlaying && voiceActive;
  const speakLabel = voiceEnabled && speechAvailable ? 'Play narrated walkthrough' : 'Play walkthrough';

  useEffect(() => {
    setSpeechAvailable(speechSynthesisSupported());
  }, []);

  useEffect(() => {
    progressRef.current = 0;
    setProgress(0);
  }, [scenario.id, currentStep.id, replayNonce, restartTick]);

  useEffect(() => {
    if (!ready || !isPlaying) return;

    const durationMs = Math.max(4, durationSec) * 1000;
    let frame = 0;
    let cancelled = false;
    const startAt = performance.now() - progressRef.current * durationMs;
    let lastPaint = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const next = Math.min(1, (now - startAt) / durationMs);
      progressRef.current = next;
      if (now - lastPaint > 160 || next >= 1) {
        lastPaint = now;
        setProgress(next);
      }
      if (next >= 1) {
        const state = useScenarioStore.getState();
        if (!state.isPlaying) return;
        const latestScenario = getScenario({
          country: state.country,
          tradeTerm: state.tradeTerm,
          serviceScope: state.serviceScope,
          loadingMode: state.loadingMode
        });
        const latestVisible = getVisibleSteps(latestScenario, state.onlyCountrySpecific);
        const index = latestVisible.findIndex((step) => step.id === state.stepId);
        if (index >= 0 && index < latestVisible.length - 1) {
          progressRef.current = 0;
          state.setStepId(latestVisible[index + 1].id);
        } else {
          state.setPlaying(false);
        }
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [
    ready,
    isPlaying,
    durationSec,
    currentStep.id,
    scenario.id,
    replayNonce,
    restartTick,
    visibleSteps.length,
    onlyCountrySpecific
  ]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && useScenarioStore.getState().isPlaying) {
        useScenarioStore.getState().setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    if (!voiceActive) {
      synth.cancel();
      narrationKeyRef.current = '';
      return;
    }

    const key = `${scenario.id}::${currentStep.id}::${replayNonce}::${restartTick}`;

    if (!isPlaying) {
      if (synth.speaking && !synth.paused) synth.pause();
      return;
    }

    if (narrationKeyRef.current === key && synth.paused) {
      synth.resume();
      return;
    }
    if (narrationKeyRef.current === key && synth.speaking) return;

    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(narration.text);
      const voice = pickNarrationVoice(synth.getVoices());
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = narration.rate;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onerror = () => undefined;
      narrationKeyRef.current = key;
      synth.speak(utterance);
    } catch {
      narrationKeyRef.current = '';
    }
  }, [
    voiceActive,
    isPlaying,
    scenario.id,
    currentStep.id,
    replayNonce,
    restartTick,
    narration.text,
    narration.rate
  ]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handlePlayPause = () => {
    const state = useScenarioStore.getState();
    if (state.isPlaying) {
      state.setPlaying(false);
      return;
    }
    if (atEnd) {
      const first = visibleSteps[0];
      if (first) state.setStepId(first.id);
    }
    state.setPlaying(true);
  };

  const handleVoiceToggle = () => {
    const next = !voiceEnabled;
    if (isPlaying) setPlaying(false);
    setVoiceEnabled(next);
    progressRef.current = 0;
    setProgress(0);
    setRestartTick((value) => value + 1);
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      handlePlayPause();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToAdjacentStep(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToAdjacentStep(1);
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      replayCurrentStep();
    }
  };

  const statusLabel = sceneMode === '3d' ? 'Enhanced 3D scene' : 'Lite animation';
  const stageLabel = `Step ${currentStep.order} of ${allSteps.length}: ${currentStep.title}. ${statusLabel}. Container ${identity.containerNumber}. ${
    identity.sealed ? `Seal ${identity.sealNumber}.` : 'Seal pending.'
  } Use Space to play or pause, the left and right arrow keys to move between steps, and R to replay.`;

  return (
    <section
      className="scene-player scene-player--immersive"
      aria-label={`Step ${currentStep.order}: animated walkthrough`}
      data-testid="scene-player"
      data-voice={voiceEnabled && speechAvailable ? 'on' : 'off'}
      data-speaking={isSpeaking ? 'true' : 'false'}
    >
      <div
        className="scene-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="animated scene"
        aria-label={stageLabel}
        aria-describedby={captionsVisible ? 'scene-caption-text' : undefined}
        onKeyDown={handleStageKeyDown}
        data-testid="scene-stage"
        data-scene-key={currentStep.threeSceneKey}
      >
        <WebGLGate
          scenario={scenario}
          step={currentStep}
          playing={isPlaying}
          reducedMotion={capabilities.reducedMotion}
          capabilities={capabilities}
          preferLite={preferLite}
          onModeChange={handleModeChange}
        />

        <div className="scene-hud scene-hud--top" aria-hidden="true">
          <span className="scene-chip scene-chip--step">
            <CountryFlag code={scenario.country} />
            Step {currentStep.order} / {allSteps.length} · {country.name}
          </span>
          <span className="scene-chip scene-chip--id">
            {identity.containerNumber} · {identity.sealed ? `Seal ${identity.sealNumber}` : 'Seal pending'}
          </span>
          {sceneLabel.twist ? <span className="scene-chip scene-chip--twist">Country twist</span> : null}
        </div>

        <button
          type="button"
          className="scene-details-btn"
          onClick={onOpenDetails}
          aria-haspopup="dialog"
          aria-label={`Open full step details for step ${currentStep.order}: ${currentStep.title}`}
        >
          <InfoIcon size={16} />
          <span>Details</span>
        </button>

        <div className="scene-caption-overlay" id="scene-caption-text" hidden={!captionsVisible}>
          <div className="scene-caption-overlay__head">
            <span className="scene-captions__badge" aria-hidden="true">
              VO
            </span>
            <span className="scene-caption-overlay__scene">{sceneLabel.scene}</span>
            <span className="scene-voice-state" aria-hidden="true">
              <span className="voice-bars">
                <i />
                <i />
                <i />
              </span>
              {voiceEnabled && speechAvailable ? 'Voiceover' : 'Captions'}
            </span>
          </div>
          <p className="scene-caption-overlay__text">{narration.text}</p>
        </div>
      </div>

      <div
        className="scene-progress"
        role="progressbar"
        aria-label="Current scene playback progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span className="scene-progress__fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }} />
      </div>

      <div className="player-controls" role="group" aria-label="Animation controls">
        <button
          type="button"
          className="icon-btn icon-btn--soft"
          onClick={() => goToAdjacentStep(-1)}
          disabled={atStart}
          aria-label="Previous step"
          title="Previous step"
        >
          <ChevronLeftIcon size={18} />
        </button>
        <button
          type="button"
          className="btn btn--primary player-controls__play"
          onClick={handlePlayPause}
          aria-label={isPlaying ? 'Pause walkthrough' : speakLabel}
          aria-pressed={isPlaying}
          title={isPlaying ? 'Pause walkthrough' : speakLabel}
        >
          {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--soft"
          onClick={replayCurrentStep}
          aria-label="Replay this step"
          title="Replay this step"
        >
          <ReplayIcon size={18} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--soft"
          onClick={() => goToAdjacentStep(1)}
          disabled={atEnd}
          aria-label="Next step"
          title="Next step"
        >
          <ChevronRightIcon size={18} />
        </button>

        <span className="player-controls__spacer" aria-hidden="true" />

        {speechAvailable ? (
          <button
            type="button"
            className={`icon-btn icon-btn--soft voice-btn ${voiceEnabled ? 'is-on' : ''} ${isSpeaking ? 'is-speaking' : ''}`}
            onClick={handleVoiceToggle}
            aria-label={voiceEnabled ? 'Turn voiceover off' : 'Turn voiceover on'}
            aria-pressed={voiceEnabled}
            title={voiceEnabled ? 'Turn voiceover off' : 'Turn voiceover on'}
          >
            {voiceEnabled ? <SpeakerIcon size={18} /> : <SpeakerOffIcon size={18} />}
          </button>
        ) : null}

        <button
          type="button"
          className={`cc-btn ${captionsVisible ? 'is-active' : ''}`}
          onClick={() => setCaptionsVisible((value) => !value)}
          aria-label={captionsVisible ? 'Hide captions' : 'Show captions'}
          aria-pressed={captionsVisible}
          title={captionsVisible ? 'Hide captions' : 'Show captions'}
        >
          CC
        </button>

        {canUse3D ? (
          <button
            type="button"
            className="btn btn--ghost player-controls__quality"
            onClick={() => setPreferLite(!preferLite)}
            aria-label={preferLite ? 'Try 3D scene' : 'Use lite visuals'}
            title={preferLite ? 'Try 3D scene' : 'Use lite visuals'}
          >
            <SparkIcon size={18} />
            <span className="player-controls__quality-label">{preferLite ? 'Try 3D' : 'Lite'}</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
