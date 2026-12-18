import { assetPath } from '@/lib/copy';

type LogoVariant = 'auto' | 'full' | 'compact' | 'icon';

interface ResponsiveLogoProps {
  variant?: LogoVariant;
  className?: string;
  href?: string;
  label?: string;
}

const LOGO_ASSETS: Record<Exclude<LogoVariant, 'auto'>, { src: string; width: number; height: number; alt: string }> = {
  full: {
    src: '/brand/globalvertical-logo.png',
    width: 199,
    height: 73,
    alt: 'GlobalVertical logo'
  },
  compact: {
    src: '/brand/globalvertical-site-logo.png',
    width: 180,
    height: 51,
    alt: 'GlobalVertical logo'
  },
  icon: {
    src: '/brand/globalvertical-mark.png',
    width: 256,
    height: 256,
    alt: 'GlobalVertical mark'
  }
};

/**
 * Uses the real company logo assets only: the supplied logo for the full lockup,
 * the official site lockup for compact spaces and the official mark for icon slots.
 */
export function ResponsiveLogo({ variant = 'auto', className = '', href = '#top', label = 'GlobalVertical — back to top' }: ResponsiveLogoProps) {
  const resolvedVariant = variant === 'auto' ? 'compact' : variant;
  const asset = LOGO_ASSETS[resolvedVariant];

  return (
    <div className={`logo-shell logo-shell--${resolvedVariant} ${className}`.trim()} data-logo-variant={resolvedVariant}>
      <a className="brand-logo" href={href} aria-label={label}>
        <span className={`logo-variant logo-variant--${resolvedVariant}`}>
          <img
            src={assetPath(asset.src)}
            alt={asset.alt}
            width={asset.width}
            height={asset.height}
            className="brand-logo__image"
            loading="eager"
            decoding="async"
          />
        </span>
      </a>
    </div>
  );
}
