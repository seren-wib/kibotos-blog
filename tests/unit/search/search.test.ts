import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _excerpt, _resetIndex, loadIndex, searchPosts } from '../../../src/features/search/search';
import type { SearchIndex } from '../../../src/features/search/types';

const post = (path: string, title: string, text: string, summary = '') => ({ path, title, summary, text });

const index: SearchIndex = {
  posts: [
    post('/kr/blog/dev/git/a/', 'Git basics', 'commit and commit and commit'),
    post('/kr/blog/dev/net/b/', 'Mesh VPN', 'Tailscale is a VPN. tailscale up. TAILSCALE status.'),
    post('/kr/blog/dev/net/c/', 'Tailscale setup', 'install it once'),
    post('/kr/blog/dev/net/d/', 'Notes', 'nothing here', 'A tailscale summary'),
    post('/kr/blog/dev/net/e/', 'Other', 'one tailscale line'),
  ],
  vocab: [],
};

describe('searchPosts', () => {
  it('FR-83 finds posts by title, summary or body without minding case', () => {
    const paths = searchPosts(index, 'TailScale').map((h) => h.path);
    expect(paths.sort()).toEqual(['/kr/blog/dev/net/b/', '/kr/blog/dev/net/c/', '/kr/blog/dev/net/d/', '/kr/blog/dev/net/e/']);
  });

  it('FR-83 a word only in the body still finds the post', () => {
    expect(searchPosts(index, 'once').map((h) => h.path)).toEqual(['/kr/blog/dev/net/c/']);
  });

  it('FR-83 title matches come first, then body match count, most first', () => {
    expect(searchPosts(index, 'tailscale').map((h) => h.path)).toEqual([
      '/kr/blog/dev/net/c/',
      '/kr/blog/dev/net/b/',
      '/kr/blog/dev/net/e/',
      '/kr/blog/dev/net/d/',
    ]);
  });

  it('FR-85 a hit has the title, the address, the body match count and an excerpt', () => {
    const [hit] = searchPosts(index, 'commit');
    expect(hit).toEqual({
      path: '/kr/blog/dev/git/a/',
      title: 'Git basics',
      count: 3,
      excerpt: { before: '', match: 'commit', after: ' and commit and commit' },
    });
  });

  it('FR-85 the excerpt keeps the case of the text', () => {
    const hit = searchPosts(index, 'tailscale').find((h) => h.path === '/kr/blog/dev/net/b/')!;
    expect(hit.excerpt.match).toBe('Tailscale');
  });

  it('FR-85 a post matched only in the summary takes the excerpt from the summary', () => {
    const [hit] = searchPosts(index, 'summary');
    expect(hit.count).toBe(0);
    expect(hit.excerpt).toEqual({ before: 'A tailscale ', match: 'summary', after: '' });
  });

  it('FR-82 a blank query finds nothing', () => {
    expect(searchPosts(index, '  ')).toEqual([]);
  });
});

describe('_excerpt', () => {
  it('FR-85 cuts 60 characters before and after the first match', () => {
    const text = `${'a'.repeat(100)}KEY${'b'.repeat(100)}KEY`;
    expect(_excerpt(text, 'key')).toEqual({ before: 'a'.repeat(60), match: 'KEY', after: 'b'.repeat(60) });
  });

  it('FR-85 no match gives null', () => {
    expect(_excerpt('abc', 'z')).toBeNull();
  });
});

describe('loadIndex', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    _resetIndex();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('FR-83 fetches /data/<locale>/search.json once per language', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => index });
    expect(await loadIndex('en')).toEqual(index);
    await loadIndex('en');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/data/en/search.json');
  });

  it('FR-83 throws when the file does not come, and tries again on the next call', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => null });
    await expect(loadIndex('kr')).rejects.toThrow();
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => index });
    expect(await loadIndex('kr')).toEqual(index);
  });
});
