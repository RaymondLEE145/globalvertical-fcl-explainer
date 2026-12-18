'use client';

import { useEffect } from 'react';
import { ResponsiveLogo } from '@/components/ResponsiveLogo';
import { HOME_HREF } from '@/lib/copy';

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (error.digest) {
      document.documentElement.dataset.errorDigest = error.digest;
    }
  }, [error.digest]);

  return (
    <div className="route-state route-state--error" role="alert">
      <ResponsiveLogo variant="compact" className="w-[172px]" />
      <p className="eyebrow">Something went wrong</p>
      <h1 className="route-state__title">The walkthrough hit an unexpected error.</h1>
      <p className="route-state__text">
        Your place in the guide is safe. Reload the page or try again; if the problem persists, open the guide from the home
        page.
      </p>
      <div className="route-state__actions">
        <button type="button" className="btn btn--primary" onClick={reset}>
          Try again
        </button>
        <a className="btn btn--secondary" href={HOME_HREF}>
          Reload the guide
        </a>
      </div>
    </div>
  );
}
