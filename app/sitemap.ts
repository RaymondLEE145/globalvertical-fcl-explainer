import type { MetadataRoute } from 'next';
import { CANONICAL_URL } from '@/lib/copy';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: CANONICAL_URL,
      lastModified: new Date('2026-12-18'),
      changeFrequency: 'monthly',
      priority: 1
    }
  ];
}
