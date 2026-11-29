import { describe, expect, it } from 'vitest';
import { getDictionary } from '../../../src/i18n';
import { en } from '../../../src/i18n/en';
import { kr } from '../../../src/i18n/kr';
import { windowSpec } from '../../../src/windows/registry';
import type { WindowKind } from '../../../src/windows/types';

type Entry = [path: string, value: string];

// Every visible string, with function entries called for one and many.
function entries(node: unknown, path = ''): Entry[] {
  if (typeof node === 'string') return [[path, node]];
  if (typeof node === 'function') return [1, 3].map((n) => [`${path}(${n})`, (node as (n: number) => string)(n)]);
  return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) => entries(v, path ? `${path}.${k}` : k));
}
const keys = (node: unknown) => entries(node).map(([p]) => p);

const KINDS: WindowKind[] = [
  'latest', 'categories', 'posts', 'glossary', 'profile', 'playground', 'rss',
  'search', 'folder', 'post', 'error', 'notices', 'info', 'privacy',
];

describe('dictionaries', () => {
  it('FR-105 getDictionary returns the dictionary of the locale', () => {
    expect(getDictionary('kr')).toBe(kr);
    expect(getDictionary('en')).toBe(en);
  });

  it('FR-105 kr and en dictionaries have the same keys', () => {
    expect(keys(en)).toEqual(keys(kr));
  });

  it('FR-105 the en dictionary has no Hangul', () => {
    const hangul = entries(en).filter(([, v]) => /[\u3131-\u318e\uac00-\ud7a3]/.test(v));
    expect(hangul).toEqual([]);
  });

  it('DR-9 no visible string says 노트북 or laptop', () => {
    const found = [...entries(kr), ...entries(en)].filter(([, v]) => /노트북|laptop/i.test(v));
    expect(found).toEqual([]);
  });

  it('FR-105 every window title key resolves in both dictionaries', () => {
    for (const d of [kr, en])
      for (const kind of KINDS) {
        const [group, key] = windowSpec(kind).titleKey.split('.');
        expect((d as unknown as Record<string, Record<string, unknown>>)[group][key], kind).toEqual(expect.any(String));
      }
  });

  it('FR-188 count.posts and count.terms follow each language', () => {
    expect(kr.count.posts(1)).toBe('글 1편');
    expect(kr.count.posts(12)).toBe('글 12편');
    expect(kr.count.terms(3)).toBe('용어 3개');
    expect(en.count.posts(1)).toBe('1 post');
    expect(en.count.posts(0)).toBe('0 posts');
    expect(en.count.posts(12)).toBe('12 posts');
    expect(en.count.terms(1)).toBe('1 term');
    expect(en.count.terms(2)).toBe('2 terms');
  });
});
