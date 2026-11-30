import { describe, expect, it } from 'vitest';
import type { CategoryNode } from '../../../src/content/types';
import { OG_TEMPLATE_VERSION, categoryLabelOf, ogFileName, ogRenderKey, wrapTitle } from '../../../src/seo/og';

const basePost = {
  locale: 'kr' as const,
  slug: 'git-rebase',
  title: 'Git rebase 정리',
  categoryLabel: '개발 / Git',
};

describe('ogFileName', () => {
  it('FR-148 ogFileName returns <slug>-<8-char hex>.png deterministically', () => {
    const a = ogFileName(basePost, 'v1:font:satori:resvg');
    const b = ogFileName(basePost, 'v1:font:satori:resvg');
    expect(a).toBe(b);
    expect(a).toMatch(/^git-rebase-[0-9a-f]{8}\.png$/);
  });

  it('FR-225 ogFileName changes when title, categoryLabel, locale, or renderKey changes', () => {
    const base = ogFileName(basePost, 'v1:font:satori:resvg');
    expect(ogFileName({ ...basePost, title: 'Git rebase 수정' }, 'v1:font:satori:resvg')).not.toBe(base);
    expect(ogFileName({ ...basePost, categoryLabel: '개발 / Docker' }, 'v1:font:satori:resvg')).not.toBe(base);
    expect(ogFileName({ ...basePost, locale: 'en' }, 'v1:font:satori:resvg')).not.toBe(base);
    expect(ogFileName(basePost, 'v2:font:satori:resvg')).not.toBe(base);
  });
});

describe('categoryLabelOf', () => {
  const tree: CategoryNode[] = [
    {
      key: 'dev',
      label: '개발',
      count: 2,
      path: '/kr/blog/dev/',
      children: [{ key: 'git', label: 'Git', count: 2, path: '/kr/blog/dev/git/' }],
    },
  ];

  it('FR-224 categoryLabelOf returns localized parent and category labels with fallback', () => {
    expect(categoryLabelOf(tree, 'dev', 'git')).toBe('개발 / Git');
    expect(categoryLabelOf(tree, 'other', 'misc')).toBe('other / misc');
  });
});

describe('wrapTitle', () => {
  const measure = (text: string) => text.length * 10;

  it('FR-247 wrapTitle keeps short titles on one line', () => {
    expect(wrapTitle('Git rebase', measure, 200, 3)).toEqual(['Git rebase']);
  });

  it('FR-247 wrapTitle wraps an 80-character title to 3 lines ending with ellipsis', () => {
    const title = 'Understanding how distributed consensus algorithms handle network partitions and leader election';
    expect(title.length).toBeGreaterThanOrEqual(80);
    const lines = wrapTitle(title, measure, 240, 3);
    expect(lines).toHaveLength(3);
    expect(lines[2].endsWith('…')).toBe(true);
    for (const line of lines) {
      expect(measure(line)).toBeLessThanOrEqual(240);
    }
  });

  it('FR-247 wrapTitle breaks unbroken long tokens without exceeding maxWidth', () => {
    const title = '가나다라마바사아자차카타파하거너더러머버서어저처커터퍼허고노도로모보소오조초코토포호';
    const lines = wrapTitle(title, measure, 100, 3);
    expect(lines).toHaveLength(3);
    expect(lines[2].endsWith('…')).toBe(true);
    for (const line of lines) {
      expect(measure(line)).toBeLessThanOrEqual(100);
    }
  });
});

describe('ogRenderKey', () => {
  it('FR-148 ogRenderKey returns a stable key with template version, font hash, and package versions', () => {
    const key = ogRenderKey();
    expect(key).toBe(ogRenderKey());
    expect(key).toContain(OG_TEMPLATE_VERSION);
    expect(key.split(':').length).toBeGreaterThanOrEqual(4);
  });
});
