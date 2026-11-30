import 'server-only';
import { slug } from 'github-slugger';
import { getGlossary } from '../content/glossary';
import { getNotices } from '../content/notices';
import { getPosts, toMeta } from '../content/posts';
import { getTree } from '../content/tree';
import { LOCALES, type Locale } from '../content/types';
import type { FeedRef, ShellData } from './types';

const LATEST = 50;
const SHELL_NOTICES = 20;

// Same addresses as scripts/generate-feeds.ts: kr keeps the old blog's paths (FR-126, FR-127).
const feedUrl = (locale: Locale, tag?: string) =>
  `/${locale === 'kr' ? '' : `${locale}/`}${tag ? `tags/${tag}/` : ''}feed.xml`;

/**
 * The data every page of a language carries, built from the content folder once per language at build
 * time (SDD 4.2.1). `npm run generate` writes it to data/<locale>/shell.json; the layout reads that file
 * through `getShellData` (builtData.ts), so a request never reads the content folder.
 */
export async function buildShellData(locale: Locale): Promise<ShellData> {
  const [tree, posts, glossary, notices] = await Promise.all([
    getTree(locale),
    getPosts(locale),
    getGlossary(),
    getNotices(locale),
  ]);
  const byDate = [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);
  const tags = [...new Set(posts.flatMap((p) => p.tags.map((t) => slug(t))))].sort();
  // Both languages' full feeds, this language's first, then this language's tag feeds (SDD 4.6.2, FR-92).
  const other = LOCALES.find((l) => l !== locale) ?? locale;
  const feeds: FeedRef[] = [
    { id: `all:${locale}`, label: 'all', url: feedUrl(locale), locale },
    { id: `all:${other}`, label: 'all', url: feedUrl(other), locale: other },
    ...tags.map((tag) => ({ id: `tag:${tag}`, label: tag, url: feedUrl(locale, tag), locale, tag })),
  ];
  return {
    locale,
    tree,
    latest: byDate.slice(0, LATEST).map(toMeta),
    totalPosts: posts.length,
    glossaryCounts: glossary.counts,
    feeds,
    notices: notices.slice(0, SHELL_NOTICES).map(({ id, title, date }) => ({ id, title, date })),
  };
}
