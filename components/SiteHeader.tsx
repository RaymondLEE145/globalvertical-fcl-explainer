'use client';

import { UI } from '@/lib/copy';
import { CompareIcon, DocumentIcon, ShareIcon } from './Icons';
import { ResponsiveLogo } from './ResponsiveLogo';

interface SiteHeaderProps {
  onOpenDocuments: () => void;
  onOpenCompare: () => void;
  onOpenShare: () => void;
}

export function SiteHeader({ onOpenDocuments, onOpenCompare, onOpenShare }: SiteHeaderProps) {
  return (
    <header className="site-header site-header--app">
      <div className="container header-inner">
        <ResponsiveLogo
          variant="compact"
          className="header-logo w-[142px] xs:w-[150px] sm:w-[162px] md:w-[176px]"
          label="GlobalVertical — back to top"
        />

        <div className="header-actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm header-action header-action--docs"
            onClick={onOpenDocuments}
            aria-label="Open document checklist"
          >
            <DocumentIcon size={18} />
            <span className="header-action-label">Documents</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm header-action"
            onClick={onOpenCompare}
            aria-label={UI.compare}
          >
            <CompareIcon size={18} />
            <span className="header-action-label">{UI.compare}</span>
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm header-action"
            onClick={onOpenShare}
            aria-label={UI.share}
          >
            <ShareIcon size={18} />
            <span className="header-action-label">{UI.share}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
