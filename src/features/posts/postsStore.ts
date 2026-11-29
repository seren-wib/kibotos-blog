import type { Locale, PostMeta } from '../../content/types';

// One request per language while the page lives (SDD 4.3.2, 4.3.3). A failed request is
// forgotten so the next call tries again.
const cache = new Map<Locale, Promise<PostMeta[]>>();

async function fetchPosts(locale: Locale): Promise<PostMeta[]> {
  const response = await fetch(`/data/${locale}/posts.json`);
  if (!response.ok) throw new Error(`/data/${locale}/posts.json answered ${response.status}`);
  return (await response.json()) as PostMeta[];
}

/** Every published post of the language, newest first, from `/data/<locale>/posts.json` (SDD 5.4.2). */
export function loadPosts(locale: Locale): Promise<PostMeta[]> {
  let pending = cache.get(locale);
  if (!pending) {
    pending = fetchPosts(locale);
    pending.catch(() => cache.delete(locale));
    cache.set(locale, pending);
  }
  return pending;
}

/** Test hook: forgets the posts in memory. */
export function _resetPosts(): void {
  cache.clear();
}
