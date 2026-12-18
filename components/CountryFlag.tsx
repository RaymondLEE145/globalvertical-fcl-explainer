import type { CountryCode } from '@/lib/types';

interface CountryFlagProps {
  code: CountryCode;
  className?: string;
  decorative?: boolean;
  label?: string;
}

const FLAG_LABELS: Record<CountryCode, string> = {
  CA: 'Flag of Canada',
  US: 'Flag of the United States',
  AU: 'Flag of Australia'
};

export function CountryFlag({ code, className = '', decorative = true, label }: CountryFlagProps) {
  const ariaProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': label ?? FLAG_LABELS[code] };

  if (code === 'CA') {
    return (
      <svg viewBox="0 0 24 16" className={`country-flag ${className}`} focusable="false" {...ariaProps}>
        <rect width="24" height="16" rx="2" fill="#FFFFFF" />
        <path d="M0 2a2 2 0 0 1 2-2h3.5v16H2a2 2 0 0 1-2-2V2ZM18.5 0H22a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5V0Z" fill="#D52B1E" />
        <path
          d="m12 3.2.9 2 1.8-1-.5 2.2 1.9-.3-.9 1.4.8 1-2.5.6.4 1.6-1.5-.7v2.2h-.8V9.9L10 10.6l.4-1.6-2.5-.6.8-1-.9-1.4 1.9.3-.5-2.2 1.8 1 .9-2Z"
          fill="#D52B1E"
        />
      </svg>
    );
  }

  if (code === 'US') {
    return (
      <svg viewBox="0 0 24 16" className={`country-flag ${className}`} focusable="false" {...ariaProps}>
        <rect width="24" height="16" rx="2" fill="#FFFFFF" />
        {[0, 2.46, 4.92, 7.38, 9.84, 12.3, 14.76].map((y) => (
          <rect key={y} x="0" y={y} width="24" height="1.23" fill="#B22234" />
        ))}
        <path d="M0 2a2 2 0 0 1 2-2h7.8v8.6H0V2Z" fill="#3C3B6E" />
        {[
          [1.6, 1.5],
          [3.5, 1.5],
          [5.4, 1.5],
          [7.3, 1.5],
          [2.5, 2.9],
          [4.4, 2.9],
          [6.3, 2.9],
          [1.6, 4.3],
          [3.5, 4.3],
          [5.4, 4.3],
          [7.3, 4.3],
          [2.5, 5.7],
          [4.4, 5.7],
          [6.3, 5.7],
          [1.6, 7.1],
          [3.5, 7.1],
          [5.4, 7.1],
          [7.3, 7.1]
        ].map(([cx, cy], index) => (
          <circle key={index} cx={cx} cy={cy} r="0.38" fill="#FFFFFF" />
        ))}
        <rect width="24" height="16" rx="2" fill="none" stroke="rgba(11,34,56,.14)" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 16" className={`country-flag ${className}`} focusable="false" {...ariaProps}>
      <rect width="24" height="16" rx="2" fill="#0B2E6B" />
      <path d="M0 2a2 2 0 0 1 2-2h10v8H0V2Z" fill="#0B2E6B" />
      <path d="M0 3.6h11.4M5.7 0v7.6" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M0 3.6h11.4M5.7 0v7.6" stroke="#D52B1E" strokeWidth="0.6" />
      <path d="M0 0l11.4 7.6M11.4 0 0 7.6" stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M0 0l11.4 7.6M11.4 0 0 7.6" stroke="#D52B1E" strokeWidth="0.45" />
      <path
        d="m12 11.2.9.55-.5 1.05 1.2-.28-.25 1.02 1.1.25-1.42.62.12 1.15-.81-.5-.34.95-.34-.95-.81.5.12-1.15-1.42-.62 1.1-.25-.25-1.02 1.2.28-.5-1.05.9-.55Z"
        fill="#FFFFFF"
      />
      <g fill="#FFFFFF">
        <circle cx="18.3" cy="4" r=".75" />
        <circle cx="20" cy="6.8" r=".6" />
        <circle cx="18.4" cy="10.2" r=".75" />
        <circle cx="16.2" cy="6.4" r=".55" />
        <circle cx="21.4" cy="9.4" r=".45" />
      </g>
      <rect width="24" height="16" rx="2" fill="none" stroke="rgba(255,255,255,.25)" />
    </svg>
  );
}
