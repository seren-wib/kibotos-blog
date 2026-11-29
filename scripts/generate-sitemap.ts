import { getPosts } from '../src/content/posts';
import { getTree } from '../src/content/tree';
import { LOCALES, type CategoryNode, type Locale, type Post } from '../src/content/types';
import { escapeXml, LANG, SITE, writeOut } from './lib';

type Entry = { path: string; lastmod: string | null };

const newest = (posts: Post[]) =>
  posts.reduce<string | null>((max, p) => {
    const day = p.lastmod ?? p.date;
    return !max || day > max ? day : max;
  }, null);

// Homes, parent categories, categories and posts of both locales; no client window address (FR-123).
// A post's lastmod is its lastmod, else its date (FR-124); a home or category takes its newest post's,
// and one with no posts has none (FR-162). Entries with a twin in the other locale get ko, en and
// x-default links (FR-163). The same input gives the same string.
export function buildSitemap(posts: Record<Locale, Post[]>, trees: Record<Locale, CategoryNode[]>): string {
  const entries: Record<Locale, Entry[]> = { kr: [], en: [] };
  for (const locale of LOCALES) {
    const list = posts[locale];
    entries[locale].push({ path: `/${locale}/`, lastmod: newest(list) });
    for (const parent of trees[locale]) {
      entries[locale].push({ path: parent.path, lastmod: newest(list.filter((p) => p.parent === parent.key)) });
      for (const child of parent.children) {
        const inside = list.filter((p) => p.parent === parent.key && p.category === child.key);
        entries[locale].push({ path: child.path, lastmod: newest(inside) });
      }
    }
    for (const post of list) entries[locale].push({ path: post.path, lastmod: post.lastmod ?? post.date });
  }
  const rest = (p: string) => p.slice(p.indexOf('/', 1));
  const twins = LOCALES.map((l) => new Set(entries[l].map((e) => rest(e.path))));
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  for (const locale of LOCALES) {
    for (const entry of entries[locale]) {
      lines.push('<url>', `<loc>${escapeXml(SITE.url + entry.path)}</loc>`);
      if (entry.lastmod) lines.push(`<lastmod>${entry.lastmod}</lastmod>`);
      const tail = rest(entry.path);
      if (twins.every((set) => set.has(tail))) {
        for (const l of LOCALES) {
          lines.push(`<xhtml:link rel="alternate" hreflang="${LANG[l]}" href="${escapeXml(`${SITE.url}/${l}${tail}`)}"/>`);
        }
        lines.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${SITE.url}/kr${tail}`)}"/>`);
      }
      lines.push('</url>');
    }
  }
  lines.push('</urlset>', '');
  return lines.join('\n');
}

export async function generateSitemap(out: string): Promise<string[]> {
  const posts = { kr: await getPosts('kr'), en: await getPosts('en') };
  const trees = { kr: await getTree('kr'), en: await getTree('en') };
  return [await writeOut(out, 'sitemap.xml', buildSitemap(posts, trees))];
}
