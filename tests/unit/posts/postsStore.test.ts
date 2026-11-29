import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _resetPosts, loadPosts } from '../../../src/features/posts/postsStore';
import { meta } from './meta';

const list = [meta({ slug: 'a' }), meta({ slug: 'b' })];
const fetchMock = vi.fn();

beforeEach(() => {
  _resetPosts();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

describe('loadPosts', () => {
  it('FR-38, FR-42 fetches /data/<locale>/posts.json', async () => {
    fetchMock.mockResolvedValue(ok(list));
    expect(await loadPosts('en')).toEqual(list);
    expect(fetchMock).toHaveBeenCalledWith('/data/en/posts.json');
  });

  it('FR-38 a second call returns the copy in memory', async () => {
    fetchMock.mockResolvedValue(ok(list));
    await loadPosts('kr');
    expect(await loadPosts('kr')).toEqual(list);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('FR-38 throws when the file does not come, and tries again on the next call', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => null });
    await expect(loadPosts('kr')).rejects.toThrow();
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await expect(loadPosts('kr')).rejects.toThrow();
    fetchMock.mockResolvedValueOnce(ok(list));
    expect(await loadPosts('kr')).toEqual(list);
  });
});
