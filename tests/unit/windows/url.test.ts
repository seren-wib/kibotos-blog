import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initialState, windowsReducer } from '../../../src/windows/reducer';
import { windowSpec } from '../../../src/windows/registry';
import type { WindowKind } from '../../../src/windows/types';
import { _pushPath, _resetHistory, pathOfWindow, syncUrl, windowFromPath } from '../../../src/windows/url';

describe('pathOfWindow', () => {
  it('FR-33 pathOfWindow returns the route address of post and folder windows', () => {
    expect(pathOfWindow('post', 'kr', { parent: 'dev', category: 'git', slug: 'x' })).toBe('/kr/blog/dev/git/x/');
    expect(pathOfWindow('folder', 'en', { parent: 'dev' })).toBe('/en/blog/dev/');
    expect(pathOfWindow('folder', 'kr', { parent: 'dev', category: 'git' })).toBe('/kr/blog/dev/git/');
  });

  it('FR-151, FR-203 pathOfWindow returns the client window addresses', () => {
    const table: [WindowKind, Record<string, string> | undefined, string][] = [
      ['posts', undefined, '/kr/posts/'],
      ['glossary', undefined, '/kr/glossary/'],
      ['glossary', { term: 'deadlock' }, '/kr/glossary/#deadlock'],
      ['profile', undefined, '/kr/about/'],
      ['playground', undefined, '/kr/playground/'],
      ['playground', { lang: 'c' }, '/kr/playground/c/'],
      ['rss', undefined, '/kr/rss/'],
      ['search', { q: 'a b' }, '/kr/search/?q=a+b'],
      ['notices', undefined, '/kr/notices/'],
      ['privacy', undefined, '/kr/privacy/'],
    ];
    for (const [kind, params, path] of table) expect(pathOfWindow(kind, 'kr', params)).toBe(path);
  });

  it('FR-33 pathOfWindow is null for windows that keep the address', () => {
    for (const kind of ['latest', 'categories', 'error', 'info'] as WindowKind[]) {
      expect(pathOfWindow(kind, 'kr')).toBeNull();
    }
  });
});

describe('windowFromPath', () => {
  it('FR-152 windowFromPath maps a client window address back to its window', () => {
    expect(windowFromPath('/kr/glossary/')).toEqual({ id: 'glossary', kind: 'glossary', path: '/kr/glossary/' });
    expect(windowFromPath('/en/about/')).toEqual({ id: 'profile', kind: 'profile', path: '/en/about/' });
    expect(windowFromPath('/kr/playground/go/')).toEqual({ id: 'playground', kind: 'playground', path: '/kr/playground/go/' });
    expect(windowFromPath('/kr/search/')?.kind).toBe('search');
  });

  it('FR-35 windowFromPath maps route addresses to post and folder windows', () => {
    expect(windowFromPath('/kr/blog/dev/git/x/')).toEqual({
      id: 'post:/kr/blog/dev/git/x/',
      kind: 'post',
      path: '/kr/blog/dev/git/x/',
    });
    expect(windowFromPath('/kr/blog/dev/')).toEqual({ id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/' });
    expect(windowFromPath('/kr/blog/dev/git/')).toEqual({ id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/git/' });
  });

  it('FR-35 windowFromPath is null for home and unknown addresses', () => {
    for (const p of ['/kr/', '/en/', '/', '/kr/nope/', '/jp/glossary/', '/kr/blog/', '/kr/blog/a/b/c/d/', '/foo.php']) {
      expect(windowFromPath(p)).toBeNull();
    }
  });

  it('FR-152 windowFromPath reads its own pathOfWindow output', () => {
    for (const kind of ['posts', 'glossary', 'profile', 'playground', 'rss', 'notices', 'privacy'] as WindowKind[]) {
      expect(windowFromPath(pathOfWindow(kind, 'en')!)?.kind).toBe(kind);
    }
  });
});

describe('windowSpec', () => {
  it('FR-8 windowSpec marks the five main menu windows', () => {
    const kinds: WindowKind[] = [
      'latest', 'categories', 'posts', 'glossary', 'profile', 'playground', 'rss', 'search',
      'folder', 'post', 'error', 'notices', 'info', 'privacy',
    ];
    expect(kinds.filter((k) => windowSpec(k).mainMenu).sort()).toEqual(['categories', 'glossary', 'playground', 'posts', 'profile']);
    for (const k of kinds) expect(windowSpec(k).titleKey).toMatch(/^window\./);
  });

  it('FR-29 windowSpec default places stay inside the desktop area', () => {
    for (const area of [{ w: 1920, h: 960 }, { w: 1280, h: 640 }]) {
      for (const k of ['latest', 'glossary', 'categories', 'post', 'posts', 'error'] as WindowKind[]) {
        const r = windowSpec(k).rect(area);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(area.w);
        expect(r.y + r.h).toBeLessThanOrEqual(area.h);
      }
    }
  });
});

describe('syncUrl', () => {
  const replace = vi.fn();
  const back = vi.fn();

  beforeEach(() => {
    _resetHistory();
    replace.mockReset();
    back.mockReset();
    let state: unknown = null;
    vi.stubGlobal('history', {
      get state() {
        return state;
      },
      pushState(next: unknown) {
        state = next;
      },
      replaceState: replace,
      back,
    });
    vi.stubGlobal('location', { pathname: '/kr/', search: '' });
  });
  afterEach(() => vi.unstubAllGlobals());

  const open = windowsReducer(initialState('/kr/'), {
    type: 'open',
    id: 'posts',
    kind: 'posts',
    path: '/kr/posts/',
    title: windowSpec('posts').titleKey,
  });

  it('FR-34 syncUrl goes back when the closed window pushed over home', () => {
    _pushPath('/kr/posts/');
    location.pathname = '/kr/posts/';
    syncUrl(open, windowsReducer(open, { type: 'close', id: 'posts' }), 'kr');
    expect(back).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('FR-33 syncUrl replaces the address with the front window on a direct entry', () => {
    const entry = initialState('/kr/posts/');
    location.pathname = '/kr/posts/';
    syncUrl(entry, windowsReducer(entry, { type: 'close', id: 'posts' }), 'kr');
    expect(back).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.anything(), '', '/kr/');
  });

  const folder = windowsReducer(initialState('/kr/'), {
    type: 'open',
    id: 'folder:dev',
    kind: 'folder',
    path: '/kr/blog/dev/',
    title: 'dev',
  });
  const moved = windowsReducer(folder, { type: 'navigateFolder', id: 'folder:dev', path: '/kr/blog/dev/git/', title: 'Git' });

  it('FR-54, FR-154 syncUrl leaves the address when a folder window moves to another folder', () => {
    _pushPath('/kr/blog/dev/');
    location.pathname = '/kr/blog/dev/';
    syncUrl(folder, moved, 'kr');
    expect(back).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('FR-34 syncUrl still goes back when a moved folder window is closed', () => {
    _pushPath('/kr/blog/dev/git/');
    location.pathname = '/kr/blog/dev/git/';
    syncUrl(moved, windowsReducer(moved, { type: 'close', id: 'folder:dev' }), 'kr');
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('FR-33 syncUrl leaves the address when the closed window did not own it', () => {
    location.pathname = '/kr/';
    syncUrl(open, windowsReducer(open, { type: 'close', id: 'posts' }), 'kr');
    syncUrl(open, windowsReducer(open, { type: 'minimize', id: 'posts' }), 'kr');
    expect(back).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
