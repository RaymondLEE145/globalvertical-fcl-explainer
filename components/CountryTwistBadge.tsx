import type { CountryCode, ScenarioStep } from '@/lib/types';
import { CountryFlag } from './CountryFlag';

interface CountryTwistBadgeProps {
  step: ScenarioStep;
  countryCode: CountryCode;
  className?: string;
  headingLabel?: string;
}

export function CountryTwistBadge({
  step,
  countryCode,
  className = '',
  headingLabel = 'Country-specific flag'
}: CountryTwistBadgeProps) {
  const isTwist = Boolean(step.isCountryTwist);
  return (
    <aside
      className={`country-badge ${isTwist ? 'country-badge--twist' : 'country-badge--lens'} ${className}`.trim()}
      aria-label={headingLabel}
    >
      <div className="country-badge__head">
        <span className="country-badge__flag">
          <CountryFlag code={countryCode} />
        </span>
        <div className="country-badge__titles">
          <p className="micro-label">{headingLabel}</p>
          <p className="country-badge__tag">
            <span>{isTwist ? 'Country twist' : 'Destination note'}</span>
            <span aria-hidden="true" className="country-badge__dot">
              ·
            </span>
            <span>{step.countryTag}</span>
          </p>
        </div>
      </div>
      <p className="country-badge__text">{step.countrySpecific}</p>
    </aside>
  );
}
