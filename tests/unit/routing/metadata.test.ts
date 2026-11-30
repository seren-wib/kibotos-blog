import { describe, expect, it } from 'vitest';
import type { Post } from '../../../src/content/types';
import { blogPostingJsonLd } from '../../../src/seo/jsonld';
import { absoluteUrl, pageMetadata } from '../../../src/seo/metadata';

const postInput = {
  kind: 'post' as const,
  locale: 'kr' as const,
  path: '/kr/blog/dev/git/git-rebase/',
  title: 'Git rebase',
  description: 'Rebase onto main without losing commits.',
  hasTranslation: true,
};

const post: Post = {
  path: '/kr/blog/dev/git/git-rebase/',
  slug: 'git-rebase',
  parent: 'dev',
  category: 'git',
  title: 'Git rebase',
  date: '2026-11-01',
  lastmod: '2026-11-20',
  level: 2,
  study: false,
  aiGenerated: false,
  hasTranslation: true,
  order: 0,
  locale: 'kr',
  tags: ['git'],
  summary: 'Rebase onto main without losing commits.',
  filePath: 'blog/kr/dev/git/git-rebase.mdx',
  body: '',
};

describe('absoluteUrl', () => {
  it('FR-121 absoluteUrl puts the site address in front of the path', () => {
    expect(absoluteUrl('/kr/')).toBe('https://kibotos.dev/kr/');
    expect(absoluteUrl('/en/feed.xml')).toBe('https://kibotos.dev/en/feed.xml');
  });
});

describe('pageMetadata', () => {
  it("FR-121 pageMetadata sets one canonical to the page's own address", () => {
    const meta = pageMetadata(postInput);
    expect(meta.alternates?.canonical).toBe('https://kibotos.dev/kr/blog/dev/git/git-rebase/');
  });

  it('FR-122 pageMetadata sets ko, en and x-default alternates', () => {
    const expected = {
      ko: 'https://kibotos.dev/kr/blog/dev/',
      en: 'https://kibotos.dev/en/blog/dev/',
      'x-default': 'https://kibotos.dev/en/blog/dev/',
    };
    for (const locale of ['kr', 'en'] as const) {
      const meta = pageMetadata({ ...postInput, kind: 'parent', locale, path: `/${locale}/blog/dev/` });
      expect(meta.alternates?.languages).toEqual(expected);
    }
    expect(pageMetadata({ ...postInput, kind: 'home', path: '/kr/' }).alternates?.languages).toEqual({
      ko: 'https://kibotos.dev/kr/',
      en: 'https://kibotos.dev/en/',
      'x-default': 'https://kibotos.dev/en/',
    });
    expect(Object.keys(pageMetadata(postInput).alternates?.languages ?? {})).toHaveLength(3);
    // A post without a translation and the tool screens have no pair.
    expect(pageMetadata({ ...postInput, hasTranslation: false }).alternates?.languages).toBeUndefined();
    expect(pageMetadata({ ...postInput, kind: 'tool', path: '/kr/glossary/' }).alternates?.languages).toBeUndefined();
  });

  it('FR-133 pageMetadata uses the post summary as the description', () => {
    const meta = pageMetadata({ ...postInput, description: post.summary });
    expect(meta.title).toBe('Git rebase');
    expect(meta.description).toBe(post.summary);
  });

  it('FR-134 pageMetadata sets Open Graph title, description, url and image', () => {
    const og = pageMetadata(postInput).openGraph as Record<string, unknown>;
    expect(og.title).toBe('Git rebase');
    expect(og.description).toBe(postInput.description);
    expect(og.url).toBe('https://kibotos.dev/kr/blog/dev/git/git-rebase/');
    expect(JSON.stringify(og.images)).toContain('https://kibotos.dev/');
    expect((pageMetadata(postInput).twitter as Record<string, unknown>)?.card).toBe('summary_large_image');
  });

  it('FR-148, FR-226 pageMetadata uses the provided share card image on post pages', () => {
    const meta = pageMetadata({ ...postInput, image: '/og/kr/git-rebase-deadbeef.png' });
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.images).toEqual([{ url: 'https://kibotos.dev/og/kr/git-rebase-deadbeef.png', width: 1200, height: 630 }]);
    expect((meta.twitter as Record<string, unknown>)?.card).toBe('summary_large_image');
  });

  it("FR-168 pageMetadata links the current locale's feed", () => {
    expect(pageMetadata(postInput).alternates?.types).toEqual({ 'application/rss+xml': 'https://kibotos.dev/feed.xml' });
    expect(pageMetadata({ ...postInput, locale: 'en', path: '/en/' }).alternates?.types).toEqual({
      'application/rss+xml': 'https://kibotos.dev/en/feed.xml',
    });
  });

  it('DR-11 pageMetadata sets noindex only on the search results', () => {
    expect(pageMetadata({ ...postInput, kind: 'search', path: '/kr/search/' }).robots).toEqual({ index: false, follow: true });
    expect(pageMetadata(postInput).robots).toBeUndefined();
  });
});

describe('blogPostingJsonLd', () => {
  it('FR-167 blogPostingJsonLd carries title, dates and address', () => {
    expect(blogPostingJsonLd(post)).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'Git rebase',
      datePublished: '2026-11-01',
      dateModified: '2026-11-20',
      url: 'https://kibotos.dev/kr/blog/dev/git/git-rebase/',
      inLanguage: 'ko',
    });
    expect(blogPostingJsonLd({ ...post, lastmod: null, locale: 'en' })).toMatchObject({
      dateModified: '2026-11-01',
      inLanguage: 'en',
    });
  });
});
