import { describe, expect, it } from 'vitest';
import { markAllRead, readIds, unreadNotices } from '../../../src/features/notices/unread';
import type { NoticeRef } from '../../../src/shell/types';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    key: (i) => Array.from(map.keys())[i] ?? null,
    removeItem: (k) => {
      map.delete(k);
    },
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

const refs: NoticeRef[] = [
  { id: 'n3', title: 'Newer', date: '2026-11-30' },
  { id: 'n2', title: 'Exactly 30 days', date: '2026-10-31' },
  { id: 'n1', title: '31 days old', date: '2026-10-30' },
];

describe('unreadNotices', () => {
  it('FR-143, FR-197, FR-201 returns unread notices within 30 days, newest first', () => {
    expect(unreadNotices(refs, [], '2026-11-30').map((n) => n.id)).toEqual(['n3', 'n2']);
    expect(unreadNotices(refs, ['n3'], '2026-11-30').map((n) => n.id)).toEqual(['n2']);
    expect(unreadNotices([refs[2]], [], '2026-11-30')).toEqual([]);
  });
});

describe('readIds and markAllRead', () => {
  it('FR-200 stores read ids per locale and drops ids not in the current list', () => {
    const s = memoryStorage({ 'notices-read:kr': JSON.stringify(['old-deleted', 'n1']) });
    expect(readIds(s, 'kr')).toEqual(['old-deleted', 'n1']);
    expect(readIds(s, 'en')).toEqual([]);
    markAllRead(s, 'kr', refs);
    expect(readIds(s, 'kr')).toEqual(['n3', 'n2', 'n1']);
    expect(readIds(s, 'en')).toEqual([]);
  });

  it('FR-200 returns empty array on broken JSON and never throws when storage fails', () => {
    const broken = memoryStorage({ 'notices-read:kr': '{not-json' });
    expect(readIds(broken, 'kr')).toEqual([]);
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    } as unknown as Storage;
    expect(readIds(throwing, 'kr')).toEqual([]);
    expect(() => markAllRead(throwing, 'kr', refs)).not.toThrow();
  });
});
