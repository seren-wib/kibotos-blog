export type FeedItem = { title: string; link: string; date: string };

/** `YYYY-MM-DD` of an RFC 822 date in UTC, or the text as written when it does not parse. */
function dayOf(text: string): string {
  const time = Date.parse(text);
  return Number.isNaN(time) ? text : new Date(time).toISOString().slice(0, 10);
}

/**
 * The first `limit` items of an RSS 2.0 feed in feed order, which is newest first for the feeds
 * scripts/generate-feeds.ts writes (SDD 5.4.7, FR-94). Text that is not XML gives an empty list.
 */
export function parseFeed(xml: string, limit: number): FeedItem[] {
  if (!xml.trim()) return [];
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) return [];
  const text = (item: Element, tag: string) => item.getElementsByTagName(tag)[0]?.textContent?.trim() ?? '';
  return Array.from(doc.getElementsByTagName('item'))
    .slice(0, limit)
    .map((item) => ({ title: text(item, 'title'), link: text(item, 'link'), date: dayOf(text(item, 'pubDate')) }));
}
