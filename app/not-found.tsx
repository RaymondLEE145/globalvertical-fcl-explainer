import { ResponsiveLogo } from '@/components/ResponsiveLogo';
import { HOME_HREF } from '@/lib/copy';

export default function NotFound() {
  return (
    <div className="route-state" role="main">
      <ResponsiveLogo variant="compact" className="w-[172px]" />
      <p className="eyebrow">Page not found</p>
      <h1 className="route-state__title">That route is not on this map.</h1>
      <p className="route-state__text">
        The page may have moved. Return to the FCL walkthrough to choose a lane and see every handoff from China to your
        delivery address.
      </p>
      <div className="route-state__actions">
        <a className="btn btn--primary" href={HOME_HREF}>
          Open the FCL walkthrough
        </a>
      </div>
    </div>
  );
}
