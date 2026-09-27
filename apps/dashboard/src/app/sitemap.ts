import type { MetadataRoute } from 'next';
import { PUBLIC_DOCS_NAV } from '@/config/public-docs';
import { PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    PUBLIC_ROUTES.home,
    PUBLIC_ROUTES.product,
    PUBLIC_ROUTES.pricing,
    PUBLIC_ROUTES.status,
    PUBLIC_ROUTES.about,
    PUBLIC_ROUTES.contact,
    PUBLIC_ROUTES.privacy,
    PUBLIC_ROUTES.terms,
  ];

  const docsPaths = PUBLIC_DOCS_NAV.map((item) => item.href);
  const all = [...new Set([...staticPaths, ...docsPaths])];

  return all.map((path) => ({
    url: `${PUBLIC_SITE.origin}${path === '/' ? '' : path}`,
    lastModified: new Date('2026-09-27'),
    changeFrequency: path === '/' || path === PUBLIC_ROUTES.product ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : path.startsWith('/docs') ? 0.7 : 0.8,
  }));
}
