import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import legacyArticles from '../src/data/legacy-articles.json' with { type: 'json' };
import legacyRoutes from '../src/data/legacy-routes.json' with { type: 'json' };

const failures: string[] = [];
const dist = new URL('../dist/', import.meta.url);
const articles = Object.values(legacyArticles);

function output(path: string) {
  const relative = path.startsWith('/') ? path.slice(1) : path;
  const decoded = new URL(relative.split('/').map(encodeURIComponent).join('/'), dist);
  if (existsSync(decoded)) return decoded;
  return new URL(relative.split('/').map((part) => encodeURIComponent(encodeURIComponent(part))).join('/'), dist);
}

function requireFile(path: string) {
  const url = output(path);
  if (!existsSync(url)) {
    failures.push('Missing output ' + path);
    return '';
  }
  return readFileSync(url, 'utf8');
}

function requireMatch(html: string, expected: string, message: string) {
  if (!html.includes(expected)) failures.push(message);
}

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

for (const path of legacyRoutes.pages) requireFile(path + 'index.html');
for (const path of legacyRoutes.rss) requireFile(path);
requireFile('/404.html');

const sitemap = requireFile('/sitemap.xml');
const urls = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) =>
  decodeURIComponent(new URL(match[1].replaceAll('&amp;', '&')).pathname)));
for (const route of legacyRoutes.sitemap) {
  if (!urls.has(route)) failures.push('Missing Sitemap URL ' + route);
}

const feed = requireFile('/index.xml');
for (const article of articles) {
  const html = requireFile(join('/post', article.slug, 'index.html'));
  for (const heading of article.headings.filter(Boolean)) {
    requireMatch(html, 'id="' + escapeAttribute(heading) + '"', article.slug + ' missing anchor #' + heading);
  }
  requireMatch(feed, escapeAttribute(article.guid), 'Missing RSS GUID ' + article.guid);
}

const analyticsEnabled = process.env.BLOG_ANALYTICS === '1';
const beacon = 'https://static.cloudflareinsights.com/beacon.min.js';
for (const path of ['/index.html', '/post/index.html', '/tags/index.html', '/post/' + articles[0].slug + '/index.html']) {
  const html = requireFile(path);
  const beacons = html.split(beacon).length - 1;
  if (beacons !== Number(analyticsEnabled)) failures.push('Unexpected Cloudflare script count in ' + path);
}

if (existsSync(output('/bingo-tools/index.html'))) failures.push('The independent tools site must keep its own path');
if (failures.length) throw new Error(failures.join('\n'));
console.log(
  'Verified ' + legacyRoutes.pages.length + ' HTML routes, ' + legacyRoutes.rss.length +
  ' RSS feeds, ' + legacyRoutes.sitemap.length + ' Sitemap URLs, and ' + articles.length +
  ' article GUIDs and heading sets.',
);
