import type { APIRoute } from 'astro';
import { description, encodePath, getPosts, getTags, postPath, site, title } from '../lib/blog';
import { xml, xmlResponse } from '../lib/xml';
import legacyRoutes from '../data/legacy-routes.json';

export async function getStaticPaths() {
  const paths = new Set(legacyRoutes.rss);
  for (const tag of getTags(await getPosts())) paths.add('/tags/' + tag.slug + '/index.xml');
  return [...paths].map((path) => ({ params: { feed: path.slice(1, -4) }, props: { path } }));
}

export const GET: APIRoute = async ({ props }) => {
  const path: string = props.path;
  const parts = path.split('/');
  const tag = parts.length === 4 && parts[1] === 'tags' ? parts[2] : undefined;
  const posts = await getPosts();
  const tagTitle = getTags(posts).find((item) => item.slug === tag)?.title;
  const feedTitle = tagTitle ? tagTitle + ' | ' + title : title;
  const archive = path === '/index.xml' || path === '/post/index.xml';
  const items = posts.filter((post) => archive || post.tags.some((item) => item.slug === tag));
  const home = new URL(encodePath(path).replace(/index\.xml$/, ''), site).href;
  const self = new URL(encodePath(path), site).href;

  return xmlResponse(
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>' +
    '<title>' + xml(feedTitle) + '</title><link>' + xml(home) + '</link>' +
    '<description>' + xml(description) + '</description><language>zh-CN</language>' +
    '<atom:link href="' + xml(self) + '" rel="self" type="application/rss+xml" />' +
    items.map((post) => {
      const url = new URL(postPath(post.slug), site).href;
      return '<item><title>' + xml(post.title) + '</title><link>' + xml(url) + '</link>' +
        '<guid>' + xml(post.guid ?? url) + '</guid><description>' + xml(post.excerpt) + '</description>' +
        '<pubDate>' + post.date.toUTCString() + '</pubDate></item>';
    }).join('\n') + '</channel></rss>',
    'application/rss+xml',
  );
};
