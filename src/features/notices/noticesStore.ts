import type { Locale, Notice } from '../../content/types';

const cache = new Map<Locale, Promise<Notice[]>>();

/** Loads `/data/<locale>/notices.json` once per locale and caches it in memory (SDD 5.6.3, FR-142). */
export function loadNotices(locale: Locale): Promise<Notice[]> {
  const hit = cache.get(locale);
  if (hit) return hit;
  const req = fetch(`/data/${locale}/notices.json`).then(async (res) => {
    if (!res.ok) throw new Error(`notices fetch failed (${res.status})`);
    return (await res.json()) as Notice[];
  });
  cache.set(locale, req);
  req.catch(() => {
    if (cache.get(locale) === req) cache.delete(locale);
  });
  return req;
}

/** Test hook to clear the in-memory cache. */
export function _resetNoticesStore(): void {
  cache.clear();
}
