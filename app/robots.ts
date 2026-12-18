import type { MetadataRoute } from 'next';
import { SITE_URL, assetUrl } from '@/lib/copy';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/'
    },
    sitemap: assetUrl('/sitemap.xml'),
    host: SITE_URL
  };
}
