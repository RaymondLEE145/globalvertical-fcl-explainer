import { ResponsiveLogo } from '@/components/ResponsiveLogo';

export default function Loading() {
  return (
    <div className="route-state" role="status" aria-live="polite">
      <ResponsiveLogo variant="compact" className="w-[172px]" />
      <div className="route-state__bar" aria-hidden="true">
        <span />
      </div>
      <p className="route-state__title">Preparing your FCL walkthrough…</p>
      <p className="route-state__text">Loading the lane selector, responsibility rail and step animation.</p>
    </div>
  );
}
