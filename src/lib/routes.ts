import legacyRoutes from '../data/legacy-routes.json';
import { archivedPosts, getPosts, getTags, homePath, pageSize, postPath, tagPath } from './blog';

type Page =
  | { kind: 'post' | 'tag'; slug: string }
  | { kind: 'home'; page: number }
  | { kind: 'archive' | 'tags' | 'categories' | 'about' }
  | { kind: 'historical'; slugs: string[]; page: number }
  | { kind: 'redirect'; target: string };

export async function blogRoutes() {
  const posts = await getPosts();
  const pages = new Map<string, Page>([
    ['/post/', { kind: 'archive' }],
    ['/tags/', { kind: 'tags' }],
    ['/categories/', { kind: 'categories' }],
    ['/about/', { kind: 'about' }],
  ]);
  for (const post of [...posts, ...archivedPosts]) {
    const path = decodeURIComponent(postPath(post.slug));
    if (pages.has(path)) throw new Error('Duplicate article route: ' + path);
    pages.set(path, { kind: 'post', slug: post.slug });
  }
  for (const tag of getTags(posts)) {
    pages.set(decodeURIComponent(tagPath(tag.slug)), { kind: 'tag', slug: tag.slug });
  }
  for (let page = 2; page <= Math.ceil(posts.length / pageSize); page++) {
    pages.set(homePath(page), { kind: 'home', page });
  }
  const pagination = new Map(Object.entries(legacyRoutes.pagination));
  for (const path of legacyRoutes.pages) {
    if (path === '/' || pages.has(path)) continue;
    const slugs = pagination.get(path);
    if (slugs?.length) {
      pages.set(path, { kind: 'historical', slugs, page: Number(path.split('/').at(-2)) });
      continue;
    }
    let target: string;
    if (path === '/page/1/') target = '/';
    else if (/^\/(?:post\/)?page\/\d+\/$/.test(path)) target = '/post/';
    else if (/^\/tags\/[^/]+\/page\/1\/$/.test(path)) target = tagPath(path.split('/')[2]);
    else throw new Error('Missing historical page: ' + path);
    pages.set(path, { kind: 'redirect', target });
  }
  return pages;
}
