import { AlertIcon } from './Icons';

interface RiskCalloutProps {
  risk: string;
  className?: string;
}

export function RiskCallout({ risk, className = '' }: RiskCalloutProps) {
  return (
    <aside className={`risk-callout ${className}`.trim()} aria-label="What goes wrong if missed">
      <div className="risk-callout__icon" aria-hidden="true">
        <AlertIcon size={20} />
      </div>
      <div>
        <h4 className="risk-callout__title">What goes wrong if missed</h4>
        <p className="risk-callout__text">{risk}</p>
      </div>
    </aside>
  );
}
