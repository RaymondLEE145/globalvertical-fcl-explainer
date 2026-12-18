'use client';

import { useEffect, useMemo, useState } from 'react';
import { PAGE_TITLE, SHARE_COPY } from '@/lib/copy';
import { useScenarioView } from '@/lib/useScenarioView';
import { buildAbsoluteShareUrl } from '@/lib/urlState';
import { CheckIcon, CopyIcon, EmailIcon, ShareIcon } from './Icons';
import { ResponsiveLogo } from './ResponsiveLogo';
import { Sheet } from './Sheet';

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
}

type CopyState = 'idle' | 'copied' | 'error';

export function ShareDialog({ open, onClose }: ShareDialogProps) {
  const { scenario, currentStep } = useScenarioView();
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [canDeviceShare, setCanDeviceShare] = useState(false);

  useEffect(() => {
    setCanDeviceShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    if (open) setCopyState('idle');
  }, [open]);

  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 4000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return buildAbsoluteShareUrl(window.location.origin, window.location.pathname, {
      country: scenario.country,
      tradeTerm: scenario.tradeTerm,
      serviceScope: scenario.serviceScope,
      loadingMode: scenario.loadingMode,
      stepId: currentStep.id
    });
  }, [scenario, currentStep.id]);

  const emailHref = useMemo(() => {
    const subject = `${SHARE_COPY.emailSubject}: ${scenario.country} · ${scenario.tradeTerm} · ${scenario.serviceScope}`;
    const body = `${scenario.title}\n\n${scenario.heroSummary}\n\nOpen the interactive walkthrough:\n${shareUrl}`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [scenario, shareUrl]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
        setCopyState('copied');
        return;
      }
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      setCopyState(ok ? 'copied' : 'error');
    } catch {
      setCopyState('error');
    }
  };

  const handleDeviceShare = async () => {
    if (!shareUrl || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: PAGE_TITLE,
        text: `${scenario.title} — an interactive GlobalVertical FCL walkthrough.`,
        url: shareUrl
      });
    } catch {
      // A dismissed share sheet is not an error for the page.
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      titleId="share-dialog-title"
      eyebrow={SHARE_COPY.eyebrow}
      title={SHARE_COPY.title}
      description={SHARE_COPY.subtitle}
      variant="center"
      closeLabel={SHARE_COPY.close}
      className="share-sheet"
    >
      <ResponsiveLogo variant="icon" className="share-sheet__logo w-[52px]" label="GlobalVertical" />
      <label htmlFor="share-url" className="micro-label share-label">
        {SHARE_COPY.linkLabel}
      </label>
      <textarea
        id="share-url"
        className="share-url"
        readOnly
        rows={4}
        value={shareUrl}
        onFocus={(event) => event.currentTarget.select()}
        spellCheck={false}
        aria-label={SHARE_COPY.linkLabel}
      />

      <div className="share-actions">
        <button type="button" className="btn btn--primary btn--full" onClick={handleCopy}>
          {copyState === 'copied' ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          {copyState === 'copied' ? 'Copied' : SHARE_COPY.copy}
        </button>
        {canDeviceShare ? (
          <button type="button" className="btn btn--secondary btn--full" onClick={handleDeviceShare}>
            <ShareIcon size={18} />
            {SHARE_COPY.deviceShare}
          </button>
        ) : null}
        <a className="btn btn--secondary btn--full" href={emailHref}>
          <EmailIcon size={18} />
          {SHARE_COPY.email}
        </a>
      </div>

      <p className="share-status" role="status" aria-live="polite">
        {copyState === 'copied' ? SHARE_COPY.copied : copyState === 'error' ? SHARE_COPY.copyFailed : ''}
      </p>
    </Sheet>
  );
}
