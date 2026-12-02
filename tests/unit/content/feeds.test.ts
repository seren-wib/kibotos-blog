import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { buildFeed } = await import('../../../scripts/generate-feeds');
const { getPosts } = await import('../../../src/content/posts');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

const parse = (xml: string) => new XMLParser({ ignoreAttributes: false, isArray: (name) => name === 'item' }).parse(xml);

describe('buildFeed', () => {
  it('FR-126 buildFeed returns an RSS 2.0 channel', async () => {
    const xml = buildFeed(await getPosts('kr'), { locale: 'kr' });
    expect(XMLValidator.validate(xml)).toBe(true);
    const { rss } = parse(xml);
    expect(rss['@_version']).toBe('2.0');
    expect(rss.channel.title).toBeTruthy();
    expect(rss.channel.link).toBe('https://kibotos.dev/kr/');
    expect(rss.channel.description).toBeTruthy();
    const basics = rss.channel.item.find((i: { title: string }) => i.title === 'Git 기초');
    expect(basics.link).toBe('https://kibotos.dev/kr/blog/dev/git/git-basics/');
    expect(basics.guid['#text'] ?? basics.guid).toBe(basics.link);
    // No build time anywhere: the newest item date (FR-162).
    expect(rss.channel.lastBuildDate).toBe(new Date('2026-11-28T00:00:00Z').toUTCString());
    const en = parse(buildFeed(await getPosts('en'), { locale: 'en' })).rss.channel;
    expect(en.link).toBe('https://kibotos.dev/en/');
    expect(en['atom:link']['@_href']).toBe('https://kibotos.dev/en/feed.xml');
  });

  it('buildFeed includes all published posts and filters by tag', async () => {
    const xml = buildFeed(await getPosts('kr'), { locale: 'kr' });
    expect(xml).toContain('AI notes');
    expect(parse(xml).rss.channel.item).toHaveLength(8);
    const git = parse(buildFeed(await getPosts('kr'), { locale: 'kr', tag: 'git' })).rss.channel;
    expect(git.item).toHaveLength(2);
    const empty = buildFeed(await getPosts('en'), { locale: 'en', tag: 'no-such-tag' });
    expect(XMLValidator.validate(empty)).toBe(true);
    expect(empty).not.toContain('<item>');
  });
});
