import type { APIRoute } from 'astro';
import legacyRoutes from '../data/legacy-routes.json';
import { encodePath, site } from '../lib/blog';
import { blogRoutes } from '../lib/routes';
import { xml, xmlResponse } from '../lib/xml';

export const GET: APIRoute = async () => {
  const paths = new Set(legacyRoutes.sitemap);
  for (const [path, page] of await blogRoutes()) {
    if (page.kind !== 'redirect' && page.kind !== 'historical' && page.kind !== 'home') paths.add(path);
  }
  return xmlResponse('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...paths].map((path) => '<url><loc>' + xml(new URL(encodePath(path), site).href) + '</loc></url>').join('\n') +
    '</urlset>');
};
