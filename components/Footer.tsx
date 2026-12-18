'use client';

import { FOOTER_COPY, OFFICIAL_SITE_URL, UI } from '@/lib/copy';
import { CompareIcon, DocumentIcon, ExternalLinkIcon } from './Icons';
import { ResponsiveLogo } from './ResponsiveLogo';

interface FooterProps {
  onOpenDocuments: () => void;
  onOpenCompare: () => void;
}

export function Footer({ onOpenDocuments, onOpenCompare }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer site-footer--light" role="contentinfo">
      <div className="container footer-light__top">
        <div className="footer-light__brand">
          <ResponsiveLogo variant="full" className="footer-logo footer-logo--light w-[190px]" label="GlobalVertical — back to top" />
          <p className="footer-light__tagline">{FOOTER_COPY.tagline}</p>
        </div>
        <div className="footer-light__actions">
          <button type="button" className="btn btn--secondary btn--sm" onClick={onOpenDocuments}>
            <DocumentIcon size={18} />
            Document checklist
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onOpenCompare}>
            <CompareIcon size={18} />
            Compare DAP vs DDP
          </button>
          <a
            className="btn btn--ghost btn--sm footer-light__official"
            href={OFFICIAL_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLinkIcon size={17} />
            {FOOTER_COPY.officialLabel}
          </a>
        </div>
      </div>

      <div className="container footer-light__bottom">
        <p>
          © {year} {FOOTER_COPY.copyright}
        </p>
        <p>{UI.incotermsNote}</p>
      </div>

      <div className="container footer-disclaimer footer-disclaimer--light">
        <p>{UI.footerNote}</p>
      </div>
    </footer>
  );
}
