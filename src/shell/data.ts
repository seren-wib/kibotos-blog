import 'server-only';
import { slug } from 'github-slugger';
import { getGlossary } from '../content/glossary';
import { getPosts, toMeta } from '../content/posts';
import { getTree } from '../content/tree';
import type { Locale } from '../content/types';
import type { FeedRef, ShellData } from './types';

const LATEST = 50;

// Same addresses as scripts/generate-feeds.ts: kr keeps the old blog's paths (FR-126, FR-127).
const feedUrl = (locale: Locale, tag?: string) =>
  `/${locale === 'kr' ? '' : `${locale}/`}${tag ? `tags/${tag}/` : ''}feed.xml`;

/**
 * The data every page of a language carries, built from the content folder once per language at build
 * time (SDD 4.2.1). `npm run generate` writes it to data/<locale>/shell.json; the layout reads that file
 * through `getShellData` (builtData.ts), so a request never reads the content folder.
 */
export async function buildShellData(locale: Locale): Promise<ShellData> {
  const [tree, posts, glossary] = await Promise.all([getTree(locale), getPosts(locale), getGlossary()]);
  const byDate = [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);
  const tags = [...new Set(posts.flatMap((p) => p.tags.map((t) => slug(t))))].sort();
  const feeds: FeedRef[] = [
    { id: 'all', label: 'all', url: feedUrl(locale), locale },
    ...tags.map((tag) => ({ id: `tag:${tag}`, label: tag, url: feedUrl(locale, tag), locale, tag })),
  ];
  return {
    locale,
    tree,
    latest: byDate.slice(0, LATEST).map(toMeta),
    totalPosts: posts.length,
    glossaryCounts: glossary.counts,
    feeds,
    // The notices module (SDD 4.10.4) fills this when it lands.
    notices: [],
  };
}
