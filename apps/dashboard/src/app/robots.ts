import type { MetadataRoute } from 'next';
import { PUBLIC_SITE } from '@/config/public-routes';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/app/', '/api/', '/operator/', '/select-workspace', '/invitations/'],
    },
    sitemap: `${PUBLIC_SITE.origin}/sitemap.xml`,
  };
}
