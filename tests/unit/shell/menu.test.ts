import { describe, expect, it } from 'vitest';
import { iconPath, menuPosition, sortIcons, type IconRef } from '../../../src/shell/menu';

describe('menuPosition', () => {
  it('FR-216 keeps the menu inside the viewport on all four edges', () => {
    expect(menuPosition({ x: 100, y: 100 }, { w: 200, h: 180 }, { w: 1280, h: 720 })).toEqual({ x: 100, y: 100 });
    expect(menuPosition({ x: 1200, y: 700 }, { w: 200, h: 180 }, { w: 1280, h: 720 })).toEqual({ x: 1080, y: 540 });
    expect(menuPosition({ x: -10, y: -5 }, { w: 200, h: 180 }, { w: 1280, h: 720 })).toEqual({ x: 0, y: 0 });
  });
});

describe('sortIcons', () => {
  const icons: IconRef[] = [
    { id: 'latest', name: '최신 글', kind: 'latest' },
    { id: 'glossary', name: '용어사전', kind: 'glossary' },
    { id: 'dev', name: '개발', kind: 'folder', parent: 'dev', path: '/kr/blog/dev/' },
  ];

  it('FR-213 preserves order for default and sorts by locale collator for name without mutating input', () => {
    const def = sortIcons(icons, 'default', 'kr');
    expect(def.map((i) => i.id)).toEqual(['latest', 'glossary', 'dev']);
    expect(def).not.toBe(icons);

    const byName = sortIcons(icons, 'name', 'kr');
    expect(byName.map((i) => i.id)).toEqual(['dev', 'glossary', 'latest']);
  });
});

describe('iconPath', () => {
  it('FR-218 returns the window path for each icon and /<locale>/ for latest', () => {
    expect(iconPath({ id: 'latest', name: 'Latest', kind: 'latest' }, 'kr')).toBe('/kr/');
    expect(iconPath({ id: 'glossary', name: 'Glossary', kind: 'glossary' }, 'en')).toBe('/en/glossary/');
    expect(iconPath({ id: 'profile', name: 'Profile', kind: 'profile' }, 'kr')).toBe('/kr/about/');
    expect(iconPath({ id: 'dev', name: 'Dev', kind: 'folder', parent: 'dev', path: '/kr/blog/dev/' }, 'kr')).toBe(
      '/kr/blog/dev/',
    );
  });
});
