import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { RssWindow } from '../../../src/features/rss/RssWindow';
import { getDictionary } from '../../../src/i18n';
import type { FeedRef } from '../../../src/shell/types';
import { setup, shellData, stubMedia } from '../features/harness';

const kr = getDictionary('kr');

const feeds: FeedRef[] = [
  { id: 'all:kr', label: 'all', url: '/feed.xml', locale: 'kr' },
  { id: 'all:en', label: 'all', url: '/en/feed.xml', locale: 'en' },
  { id: 'tag:git', label: 'git', url: '/tags/git/feed.xml', locale: 'kr', tag: 'git' },
  { id: 'tag:empty', label: 'empty', url: '/tags/empty/feed.xml', locale: 'kr', tag: 'empty' },
];

const item = (n: number) =>
  `<item><title>Post ${n}</title><link>https://kibotos.dev/kr/blog/p${n}/</link><pubDate>${new Date(
    Date.UTC(2026, 10, 20 - n),
  ).toUTCString()}</pubDate></item>`;
const rss = (n: number) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${Array.from({ length: n }, (_, i) => item(i + 1)).join('')}</channel></rss>`;

const files: Record<string, string> = { '/feed.xml': rss(7), '/tags/git/feed.xml': rss(2), '/tags/empty/feed.xml': rss(0) };
const fetchMock = vi.fn();
const serve = () =>
  fetchMock.mockImplementation(async (url: string) =>
    url in files ? { ok: true, status: 200, text: async () => files[url] } : { ok: false, status: 404, text: async () => '' },
  );
const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});

const mount = () => setup(<RssWindow />, shellData({ feeds }), '/kr/rss/');
const row = (id: string) => document.querySelector(`[data-feed="${id}"]`) as HTMLElement;
const preview = () => screen.getByRole('region', { name: kr.rss.preview });

beforeEach(() => {
  stubMedia();
  fetchMock.mockReset();
  serve();
  vi.stubGlobal('fetch', fetchMock);
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('RssWindow', () => {
  it('FR-92 lists both full feeds and the tag feeds with their absolute addresses', () => {
    mount();
    expect(document.querySelectorAll('[data-feed]')).toHaveLength(4);
    expect(within(row('all:kr')).getByText(kr.rss.all(kr.language.kr))).toBeTruthy();
    expect(within(row('all:en')).getByText(kr.rss.all(kr.language.en))).toBeTruthy();
    expect(within(row('tag:git')).getByText(kr.rss.tag('git'))).toBeTruthy();
    expect(row('all:kr').querySelector('code')?.textContent).toBe(`${location.origin}/feed.xml`);
    expect(row('all:en').querySelector('code')?.textContent).toBe(`${location.origin}/en/feed.xml`);
  });

  it('FR-92 opening the window fetches no feed', () => {
    mount();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(within(preview()).getByText(kr.rss.choose)).toBeTruthy();
  });

  it('FR-93 "주소 복사" writes the absolute feed address and says it was copied', async () => {
    mount();
    const button = within(row('tag:git')).getByRole('button', { name: new RegExp(`^${kr.rss.copy}`) });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/tags/git/feed.xml`);
    expect(button.textContent).toBe(kr.rss.copied);
  });

  it('FR-94 choosing a feed fetches it and shows its 5 latest posts with dates', async () => {
    mount();
    fireEvent.click(within(row('all:kr')).getByRole('button', { name: kr.rss.all(kr.language.kr) }));
    expect(fetchMock).toHaveBeenCalledWith('/feed.xml');
    await waitFor(() => expect(within(preview()).getAllByRole('link')).toHaveLength(5));
    const links = within(preview()).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Post 1', 'Post 2', 'Post 3', 'Post 4', 'Post 5']);
    expect(links[0].getAttribute('href')).toBe('https://kibotos.dev/kr/blog/p1/');
    expect(within(preview()).getByText('2026-11-19')).toBeTruthy();
    expect(within(row('all:kr')).getByRole('button', { name: kr.rss.all(kr.language.kr) }).getAttribute('aria-pressed')).toBe('true');
  });

  it('FR-94 a feed with no items says there are no posts yet', async () => {
    mount();
    fireEvent.click(within(row('tag:empty')).getByRole('button', { name: kr.rss.tag('empty') }));
    await waitFor(() => expect(within(preview()).getByText(kr.rss.empty)).toBeTruthy());
  });

  it('FR-94 a feed that fails shows the fetch error, and retrying fetches it again', async () => {
    mount();
    fireEvent.click(within(row('all:en')).getByRole('button', { name: kr.rss.all(kr.language.en) }));
    await waitFor(() => expect(within(preview()).getByText(kr.rss.failed)).toBeTruthy());
    files['/en/feed.xml'] = rss(1);
    fireEvent.click(within(preview()).getByRole('button', { name: kr.rss.retry }));
    await waitFor(() => expect(within(preview()).getAllByRole('link')).toHaveLength(1));
    expect(fetchMock.mock.calls.filter(([u]) => u === '/en/feed.xml')).toHaveLength(2);
    delete files['/en/feed.xml'];
  });
});
