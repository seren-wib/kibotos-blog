import type { Locale } from '../../content/types';
import type { PostHit, SearchIndex } from './types';

const AROUND = 60;

/** The first match of `q` (lower case) in `text` with 60 characters on each side, or null (SDD 4.5.2, FR-85). */
export function _excerpt(text: string, q: string): PostHit['excerpt'] | null {
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return null;
  const end = at + q.length;
  return {
    before: text.slice(Math.max(0, at - AROUND), at),
    match: text.slice(at, end),
    after: text.slice(end, end + AROUND),
  };
}

function countOf(haystack: string, needle: string): number {
  let n = 0;
  for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, at + needle.length)) n++;
  return n;
}

/**
 * Posts whose title, summary or body holds `query`, case-insensitive. Title matches first, then
 * body match count, most first; ties keep the index order (SDD 5.4.6, FR-83, FR-85).
 */
export function searchPosts(index: SearchIndex, query: string): PostHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: (PostHit & { inTitle: boolean })[] = [];
  for (const post of index.posts) {
    const inTitle = post.title.toLowerCase().includes(q);
    const count = countOf(post.text.toLowerCase(), q);
    const inSummary = post.summary.toLowerCase().includes(q);
    if (!inTitle && !count && !inSummary) continue;
    const excerpt = _excerpt(post.text, q) ??
      _excerpt(post.summary, q) ??
      _excerpt(post.title, q) ?? { before: '', match: '', after: '' };
    hits.push({ path: post.path, title: post.title, count, excerpt, inTitle });
  }
  hits.sort((a, b) => Number(b.inTitle) - Number(a.inTitle) || b.count - a.count);
  return hits.map(({ path, title, count, excerpt }) => ({ path, title, count, excerpt }));
}

// One request per language while the page lives; fetched on the first search, never on the home (NFR-3).
const cache = new Map<Locale, Promise<SearchIndex>>();

/** The search index of the language from `/data/<locale>/search.json`. Throws when it does not come. */
export function loadIndex(locale: Locale): Promise<SearchIndex> {
  let pending = cache.get(locale);
  if (!pending) {
    pending = fetch(`/data/${locale}/search.json`).then(async (response) => {
      if (!response.ok) throw new Error(`/data/${locale}/search.json answered ${response.status}`);
      return (await response.json()) as SearchIndex;
    });
    pending.catch(() => cache.delete(locale));
    cache.set(locale, pending);
  }
  return pending;
}

/** Test hook: forgets the indexes in memory. */
export function _resetIndex(): void {
  cache.clear();
}
