import { getCollection, type CollectionEntry } from 'astro:content';
import legacyArticles from '../data/legacy-articles.json';
import legacyRoutes from '../data/legacy-routes.json';
import archivedArticles from '../data/archived-articles.json';

export const title = 'Bingo’s Blog';
export const site = 'https://ygbingo.github.io';
export const description = 'YG.Bingo 的技术博客，记录 AI 工具、Python 工程和日常开发实践。';
export const toolsUrl = new URL('/bingo-tools/', site).href;
export const githubUrl = 'https://github.com/ygbingo';
export const pageSize = 10;

export interface Tag {
  slug: string;
  title: string;
}

export interface Post {
  slug: string;
  title: string;
  date: Date;
  excerpt: string;
  tags: Tag[];
  guid?: string;
  entry?: CollectionEntry<'posts'>;
  html?: string;
}

const legacy = new Map(Object.entries(legacyArticles));
const tagNames = new Map(Object.entries(legacyRoutes.tags));
const archivedBodies = import.meta.glob<string>('../data/archived/*.html', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai',
});

export function formatDate(date: Date) {
  return dateFormat.format(date).replaceAll('/', '.');
}

function slugify(text: string) {
  return text.normalize('NFC').trim().toLowerCase().replace(/[^\p{L}\p{N}+-]+/gu, '-').replace(/^-|-$/g, '');
}

function summarize(markdown: string) {
  const paragraph = markdown.split(/\r?\n\s*\r?\n/).find((part) => {
    const text = part.trim();
    return text && !/^(?:#|!\[|>|```|<!--|[-*] )/.test(text);
  }) ?? '';
  const text = paragraph.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
  return text.length > 140 ? text.slice(0, 140) + '…' : text;
}

let posts: Promise<Post[]> | undefined;

export function getPosts() {
  if (import.meta.env.DEV) return loadPosts();
  posts ??= loadPosts();
  return posts;
}

async function loadPosts(): Promise<Post[]> {
  const entries = await getCollection('posts', ({ data }) => !data.draft);
  return entries.map((entry): Post => {
    const original = legacy.get(entry.id);
    const { data } = entry;
    const tags = data.tags.map((name) => {
      const known = original?.tags.find((tag) => tag.title.toLowerCase() === name.toLowerCase());
      const slug = known?.slug ?? slugify(name);
      return { slug, title: tagNames.get(slug) ?? known?.title ?? name };
    });
    return {
      entry,
      slug: original?.slug ?? data.slug ?? slugify(entry.id),
      title: data.title,
      date: data.date,
      excerpt: data.description ?? original?.excerpt ?? summarize(entry.body ?? ''),
      tags,
      guid: original?.guid,
    };
  }).sort((a, b) => b.date.getTime() - a.date.getTime() || a.slug.localeCompare(b.slug));
}

export const archivedPosts: Post[] = archivedArticles.map((article) => {
  const path = '../data/archived/' + article.slug + '.html';
  const html = Object.entries(archivedBodies).find(([key]) => key.normalize('NFC') === path.normalize('NFC'))?.[1];
  if (html === undefined) throw new Error('Missing historical article body: ' + article.slug);
  return { ...article, date: new Date(article.date), html: html.replace(/<(\/?)(h1)(?=[\s>])/gi, '<$1h2') };
});

export function getTags(posts: Post[]) {
  const tags = new Map([...tagNames].map(([slug, title]) => [slug, { slug, title, count: 0 }]));
  for (const post of posts) {
    for (const tag of post.tags) {
      const current = tags.get(tag.slug);
      tags.set(tag.slug, { ...tag, count: (current?.count ?? 0) + 1 });
    }
  }
  return [...tags.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'zh-CN'));
}

export const postPath = (slug: string) => '/post/' + encodeURIComponent(slug) + '/';
export const tagPath = (slug: string) => '/tags/' + encodeURIComponent(slug) + '/';
export const homePath = (page: number) => page === 1 ? '/' : '/page/' + page + '/';
export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');
