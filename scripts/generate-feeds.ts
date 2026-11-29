import { slug } from 'github-slugger';
import { getPosts } from '../src/content/posts';
import { LOCALES, type Locale, type Post } from '../src/content/types';
import { escapeXml, LANG, SITE, writeOut } from './lib';

// kr keeps the old blog's feed addresses (/feed.xml, /tags/<tag>/feed.xml); en lives under /en/ (FR-126, FR-127).
const feedPath = (locale: Locale, tag?: string) =>
  `${locale === 'kr' ? '' : `${locale}/`}${tag ? `tags/${tag}/` : ''}feed.xml`;

const rfc822 = (day: string) => new Date(`${day}T00:00:00Z`).toUTCString();

// RSS 2.0 for one locale, or one tag of it when `tag` (a github-slugger tag slug) is given.
// AI posts never go in (FR-128, DR-6); a tag with only AI posts gives a channel with no items (FR-166).
// lastBuildDate is the newest item's date, not the build time (FR-162).
export function buildFeed(posts: Post[], options: { locale: Locale; tag?: string }): string {
  const { locale, tag } = options;
  const items = posts
    .filter((p) => !p.aiGenerated && (!tag || p.tags.some((t) => slug(t) === tag)))
    .sort((a, b) => (a.date === b.date ? (a.slug < b.slug ? -1 : 1) : a.date < b.date ? 1 : -1));
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    `<title>${escapeXml(tag ? `${SITE.title} · ${tag}` : SITE.title)}</title>`,
    `<link>${SITE.url}/${locale}/</link>`,
    `<description>${escapeXml(SITE.description)}</description>`,
    `<language>${LANG[locale]}</language>`,
    ...(items.length ? [`<lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>`] : []),
    `<atom:link href="${SITE.url}/${feedPath(locale, tag)}" rel="self" type="application/rss+xml"/>`,
  ];
  for (const post of items) {
    const link = `${SITE.url}${post.path}`;
    lines.push(
      '<item>',
      `<title>${escapeXml(post.title)}</title>`,
      `<link>${link}</link>`,
      `<guid isPermaLink="true">${link}</guid>`,
      ...(post.summary ? [`<description>${escapeXml(post.summary)}</description>`] : []),
      `<pubDate>${rfc822(post.date)}</pubDate>`,
      ...post.tags.map((t) => `<category>${escapeXml(t)}</category>`),
      '</item>',
    );
  }
  lines.push('</channel>', '</rss>', '');
  return lines.join('\n');
}

// Every tag used by a published post of the locale gets a feed, AI posts included (FR-166).
export async function generateFeeds(out: string): Promise<string[]> {
  const written: string[] = [];
  for (const locale of LOCALES) {
    const posts = await getPosts(locale);
    written.push(await writeOut(out, feedPath(locale), buildFeed(posts, { locale })));
    const tags = [...new Set(posts.flatMap((p) => p.tags.map((t) => slug(t))))].sort();
    for (const tag of tags) {
      written.push(await writeOut(out, feedPath(locale, tag), buildFeed(posts, { locale, tag })));
    }
  }
  return written;
}
