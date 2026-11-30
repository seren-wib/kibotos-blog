import { afterEach, describe, expect, it, vi } from 'vitest';
import { _resetNoticesStore, loadNotices } from '../../../src/features/notices/noticesStore';

const origFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = origFetch;
  _resetNoticesStore();
});

describe('loadNotices', () => {
  it('FR-142 fetches /data/<locale>/notices.json once per locale and caches it', async () => {
    const sample = [{ id: 'n1', type: 'update', title: 'Hi', date: '2026-11-30', start: null, end: null, html: '<p>Hi</p>' }];
    const fn = vi.fn().mockResolvedValue({ ok: true, json: async () => sample });
    globalThis.fetch = fn as unknown as typeof fetch;

    expect(await loadNotices('kr')).toEqual(sample);
    expect(await loadNotices('kr')).toEqual(sample);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('/data/kr/notices.json');
  });

  it('FR-142 throws on failure and retries on the next call', async () => {
    const fn = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => [] });
    globalThis.fetch = fn as unknown as typeof fetch;

    await expect(loadNotices('en')).rejects.toThrow();
    expect(await loadNotices('en')).toEqual([]);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
