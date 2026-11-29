// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { parseFeed } from '../../../src/features/rss/parseFeed';

// SDD 5.4.7. The XML has the shape scripts/generate-feeds.ts writes.
const item = (n: number) => `<item>
<title>Post ${n} &amp; more</title>
<link>https://kibotos.dev/kr/blog/dev/post-${n}/</link>
<guid isPermaLink="true">https://kibotos.dev/kr/blog/dev/post-${n}/</guid>
<pubDate>${new Date(Date.UTC(2026, 10, 20 - n)).toUTCString()}</pubDate>
<category>dev</category>
</item>`;

const feed = (items: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>kibotos.dev</title>
<link>https://kibotos.dev/kr/</link>
<description>blog</description>
${items.join('\n')}
</channel>
</rss>
`;

describe('parseFeed', () => {
  it('FR-94 returns the first items in feed order with title, link and day', () => {
    const list = parseFeed(feed([1, 2, 3, 4, 5, 6, 7].map(item)), 5);
    expect(list).toHaveLength(5);
    expect(list[0]).toEqual({ title: 'Post 1 & more', link: 'https://kibotos.dev/kr/blog/dev/post-1/', date: '2026-11-19' });
    expect(list.map((p) => p.title)).toEqual([1, 2, 3, 4, 5].map((n) => `Post ${n} & more`));
  });

  it('FR-94 a feed with fewer items than the limit returns all of them', () => {
    expect(parseFeed(feed([item(1), item(2)]), 5)).toHaveLength(2);
  });

  it('FR-166 a channel with no items returns an empty list', () => {
    expect(parseFeed(feed([]), 5)).toEqual([]);
  });

  it('FR-94 text that is not XML returns an empty list', () => {
    expect(parseFeed('<!doctype html><html><body>Not found</body>', 5)).toEqual([]);
    expect(parseFeed('', 5)).toEqual([]);
    expect(parseFeed('{"not": "xml"}', 5)).toEqual([]);
  });

  it('FR-94 a pubDate that does not parse is kept as written', () => {
    const odd = item(1).replace(/<pubDate>.*<\/pubDate>/, '<pubDate>someday</pubDate>');
    expect(parseFeed(feed([odd]), 5)[0].date).toBe('someday');
  });
});
