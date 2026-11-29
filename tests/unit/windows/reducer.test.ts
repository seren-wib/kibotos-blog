import { describe, expect, it } from 'vitest';
import { activeWindow, initialState, windowsReducer } from '../../../src/windows/reducer';
import type { WindowAction, WindowState, WindowsState } from '../../../src/windows/types';

const visible = (s: WindowsState) => s.windows.filter((w) => !w.minimized);
const byId = (s: WindowsState, id: string) => s.windows.find((w) => w.id === id);
const run = (s: WindowsState, ...actions: WindowAction[]) => actions.reduce(windowsReducer, s);

const post = {
  id: 'post:/kr/blog/dev/git/x/',
  kind: 'post',
  path: '/kr/blog/dev/git/x/',
  title: 'X',
} as const;

describe('initialState', () => {
  it('FR-29 initialState opens latest, glossary and categories on the home address', () => {
    const s = initialState('/kr/');
    expect(s.windows.map((w) => w.id).sort()).toEqual(['categories', 'glossary', 'latest']);
    expect(s.windows.every((w) => !w.maximized && !w.minimized && !w.entry)).toBe(true);
    expect(s.phone).toBe(false);
  });

  it('FR-30 initialState opens no window on the home address at phone width', () => {
    const s = windowsReducer(initialState('/kr/'), { type: 'setPhone', phone: true });
    expect(visible(s)).toHaveLength(0);
  });

  it('FR-35 initialState opens the route window maximized on direct entry', () => {
    const s = initialState('/kr/blog/dev/git/x/');
    expect(s.windows).toHaveLength(1);
    expect(s.windows[0]).toMatchObject({ id: post.id, kind: 'post', path: post.path, maximized: true, entry: true });
    expect(s.windows[0].restore).not.toBeNull();
  });

  it('FR-152 initialState opens a client window maximized on its address', () => {
    const s = initialState('/en/glossary/');
    expect(s.windows).toHaveLength(1);
    expect(s.windows[0]).toMatchObject({ id: 'glossary', path: '/en/glossary/', maximized: true, entry: true });
  });

  it('FR-114 initialState opens the error dialog on an unknown address', () => {
    for (const p of ['/kr/nope/', '/kr/blog/a/b/c/d/', '/foo.php']) {
      const s = initialState(p);
      expect(s.windows.map((w) => w.kind)).toEqual(['error']);
    }
  });

  it('FR-29 initialState is the same for the same address', () => {
    expect(initialState('/kr/')).toEqual(initialState('/kr/'));
  });
});

describe('windowsReducer', () => {
  it('FR-10 windowsReducer taskbarClick opens a closed or minimized window in front', () => {
    const home = initialState('/kr/');
    const opened = run(home, { type: 'taskbarClick', id: 'posts', kind: 'posts', path: '/kr/posts/', title: 'posts' });
    expect(activeWindow(opened)?.id).toBe('posts');

    const minimized = run(home, { type: 'minimize', id: 'latest' });
    const back = run(minimized, { type: 'taskbarClick', id: 'latest', kind: 'latest', path: null, title: 'latest' });
    expect(byId(back, 'latest')?.minimized).toBe(false);
    expect(activeWindow(back)?.id).toBe('latest');
  });

  it('FR-11 windowsReducer taskbarClick minimizes the front window', () => {
    const home = initialState('/kr/');
    const front = activeWindow(home)!;
    const s = run(home, { type: 'taskbarClick', id: front.id, kind: front.kind, path: front.path, title: front.title });
    expect(byId(s, front.id)?.minimized).toBe(true);
    expect(s.windows).toHaveLength(3);
  });

  it('FR-12 windowsReducer taskbarClick brings a covered window to the front', () => {
    const home = initialState('/kr/');
    const covered = home.windows.find((w) => w.id !== activeWindow(home)!.id)!;
    const s = run(home, { type: 'taskbarClick', id: covered.id, kind: covered.kind, path: covered.path, title: covered.title });
    expect(activeWindow(s)?.id).toBe(covered.id);
    expect(byId(s, covered.id)?.minimized).toBe(false);
  });

  it('FR-13 windowsReducer minimizeAll hides every window and keeps them', () => {
    const s = run(initialState('/kr/'), { type: 'minimizeAll' });
    expect(visible(s)).toHaveLength(0);
    expect(s.windows).toHaveLength(3);
    expect(activeWindow(s)).toBeNull();
  });

  it('FR-22 windowsReducer move shifts the window by the drag distance', () => {
    const home = initialState('/kr/');
    const before = byId(home, 'glossary')!.rect;
    const s = run(home, { type: 'move', id: 'glossary', dx: 100, dy: 50 });
    expect(byId(s, 'glossary')!.rect).toEqual({ ...before, x: before.x + 100, y: before.y + 50 });
  });

  it('FR-22 windowsReducer move is ignored while maximized', () => {
    const s0 = initialState('/kr/blog/dev/git/x/');
    const s = run(s0, { type: 'move', id: post.id, dx: 100, dy: 50 });
    expect(s).toBe(s0);
  });

  it('FR-23 windowsReducer minimize hides the window', () => {
    const s = run(initialState('/kr/'), { type: 'minimize', id: 'glossary' });
    expect(byId(s, 'glossary')?.minimized).toBe(true);
    expect(s.windows).toHaveLength(3);
  });

  it('FR-24, FR-25 windowsReducer toggleMaximize fills the desktop and restores', () => {
    const home = initialState('/kr/');
    const rect = byId(home, 'glossary')!.rect;
    const max = run(home, { type: 'toggleMaximize', id: 'glossary' });
    expect(byId(max, 'glossary')).toMatchObject({ maximized: true, restore: rect });
    const back = run(max, { type: 'toggleMaximize', id: 'glossary' });
    expect(byId(back, 'glossary')).toMatchObject({ maximized: false, rect, restore: null });
  });

  it('FR-25 windowsReducer toggleMaximize restores a directly entered window to its default place', () => {
    const s = run(initialState('/kr/blog/dev/git/x/'), { type: 'toggleMaximize', id: post.id });
    const w = byId(s, post.id)!;
    expect(w.maximized).toBe(false);
    expect(w.rect.w).toBeGreaterThan(0);
  });

  it('FR-27 windowsReducer close removes a non-menu window', () => {
    const opened = run(initialState('/kr/'), { type: 'open', ...post });
    expect(byId(opened, post.id)).toBeDefined();
    const s = run(opened, { type: 'close', id: post.id });
    expect(byId(s, post.id)).toBeUndefined();
  });

  it('FR-28 windowsReducer focus makes only that window active', () => {
    const home = initialState('/kr/');
    const back = home.windows.find((w) => w.id !== activeWindow(home)!.id)!;
    const s = run(home, { type: 'focus', id: back.id });
    expect(activeWindow(s)?.id).toBe(back.id);
    expect(s.windows.filter((w) => w.z === Math.max(...s.windows.map((x) => x.z)))).toHaveLength(1);
  });

  it('FR-31 windowsReducer opens every window maximized at phone width', () => {
    const phone = run(initialState('/kr/'), { type: 'setPhone', phone: true });
    const s = run(
      phone,
      { type: 'open', id: 'glossary', kind: 'glossary', path: '/kr/glossary/', title: 'g' },
      { type: 'open', ...post },
    );
    expect(s.windows.map((w) => w.maximized)).toEqual([true, true]);
  });

  it('FR-31 windowsReducer setPhone maximizes the windows already open', () => {
    const s = run(
      initialState('/kr/'),
      { type: 'open', ...post },
      { type: 'setPhone', phone: true },
    );
    expect(s.windows.map((w) => [w.id, w.maximized])).toEqual([[post.id, true]]);
  });

  it('FR-33 windowsReducer open adds a route window as loading until it registers', () => {
    const s = run(initialState('/kr/'), { type: 'open', ...post });
    expect(byId(s, post.id)).toMatchObject({ status: 'loading', entry: false });
    expect(activeWindow(s)?.id).toBe(post.id);
    const ready = run(s, { type: 'register', id: post.id, title: 'Real title', meta: { hasTranslation: true } });
    expect(byId(ready, post.id)).toMatchObject({ status: 'ready', title: 'Real title', meta: { hasTranslation: true } });
  });

  it('FR-151 windowsReducer open adds a client window ready', () => {
    const s = run(initialState('/kr/'), { type: 'open', id: 'posts', kind: 'posts', path: '/kr/posts/', title: 'p' });
    expect(byId(s, 'posts')).toMatchObject({ status: 'ready', path: '/kr/posts/' });
  });

  it('FR-33 windowsReducer open of an open window brings it to front without a second copy', () => {
    const s = run(
      initialState('/kr/'),
      { type: 'open', ...post },
      { type: 'minimize', id: post.id },
      { type: 'focus', id: 'glossary' },
      { type: 'open', ...post },
    );
    expect(s.windows.filter((w) => w.id === post.id)).toHaveLength(1);
    expect(activeWindow(s)?.id).toBe(post.id);
  });

  it('FR-54 windowsReducer navigateFolder changes the path and title of the same folder window', () => {
    const s = run(
      initialState('/kr/'),
      { type: 'open', id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/', title: 'dev' },
      { type: 'navigateFolder', id: 'folder:dev', path: '/kr/blog/dev/git/', title: 'git' },
    );
    expect(s.windows.filter((w) => w.kind === 'folder')).toHaveLength(1);
    expect(byId(s, 'folder:dev')).toMatchObject({ path: '/kr/blog/dev/git/', title: 'git' });
  });

  it('FR-34 windowsReducer popstate closes the window that owned the address', () => {
    const opened = run(initialState('/kr/'), { type: 'open', ...post });
    const s = run(opened, { type: 'popstate', from: post.path, to: '/kr/' });
    expect(byId(s, post.id)).toBeUndefined();
    expect(s.windows).toHaveLength(3);
  });

  it('FR-34 windowsReducer popstate inside a folder window keeps the window', () => {
    const s = run(
      initialState('/kr/'),
      { type: 'open', id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/', title: 'dev' },
      { type: 'navigateFolder', id: 'folder:dev', path: '/kr/blog/dev/git/', title: 'git' },
      { type: 'popstate', from: '/kr/blog/dev/git/', to: '/kr/blog/dev/' },
    );
    expect(byId(s, 'folder:dev')?.path).toBe('/kr/blog/dev/');
  });

  it('FR-34 windowsReducer popstate brings the next address window to front or opens it', () => {
    const s = run(
      initialState('/kr/'),
      { type: 'open', id: 'posts', kind: 'posts', path: '/kr/posts/', title: 'p' },
      { type: 'open', ...post },
      { type: 'popstate', from: post.path, to: '/kr/posts/' },
    );
    expect(activeWindow(s)?.id).toBe('posts');

    const forward = run(s, { type: 'popstate', from: '/kr/posts/', to: '/kr/rss/' });
    expect(byId(forward, 'posts')).toBeUndefined();
    expect(activeWindow(forward)?.id).toBe('rss');

    const route = run(forward, { type: 'popstate', from: '/kr/rss/', to: post.path });
    expect(byId(route, post.id)?.status).toBe('loading');
  });

  it('FR-28 activeWindow skips minimized windows', () => {
    const home = initialState('/kr/');
    const front = activeWindow(home)!;
    const s = run(home, { type: 'minimize', id: front.id });
    expect(activeWindow(s)?.id).not.toBe(front.id);
    expect(activeWindow(s)).not.toBeNull();
  });

  it('FR-28 windowsReducer returns the same state for an unknown window id', () => {
    const home = initialState('/kr/');
    const actions: WindowAction[] = [
      { type: 'close', id: 'nope' },
      { type: 'minimize', id: 'nope' },
      { type: 'toggleMaximize', id: 'nope' },
      { type: 'focus', id: 'nope' },
      { type: 'move', id: 'nope', dx: 1, dy: 1 },
      { type: 'register', id: 'nope', title: 't', meta: null },
      { type: 'navigateFolder', id: 'nope', path: '/kr/blog/x/', title: 'x' },
    ];
    for (const a of actions) expect(windowsReducer(home, a)).toBe(home);
  });

  it('FR-29 windowsReducer setPhone places the home windows for the real desktop size', () => {
    const s = run(initialState('/kr/'), { type: 'setPhone', phone: false, area: { w: 1280, h: 640 } });
    for (const w of s.windows as WindowState[]) {
      expect(w.rect.x + w.rect.w).toBeLessThanOrEqual(1280);
      expect(w.rect.y + w.rect.h).toBeLessThanOrEqual(640);
    }
  });
});

describe('load failure and not found', () => {
  const opened = () => run(initialState('/kr/'), { type: 'open', ...post });

  it('FR-33 fail turns a loading route window into the fetch error and keeps it open', () => {
    const s = run(opened(), { type: 'fail', id: post.id });
    expect(byId(s, post.id)).toMatchObject({ status: 'error', path: post.path });
  });

  it('FR-33 retry turns a failed window back into loading', () => {
    const s = run(opened(), { type: 'fail', id: post.id }, { type: 'retry', id: post.id });
    expect(byId(s, post.id)?.status).toBe('loading');
  });

  it('FR-33 fail and retry leave ready windows alone', () => {
    const home = initialState('/kr/');
    expect(windowsReducer(home, { type: 'fail', id: 'latest' })).toBe(home);
    expect(windowsReducer(home, { type: 'retry', id: 'latest' })).toBe(home);
    const ready = run(opened(), { type: 'register', id: post.id, title: 'X', meta: null });
    expect(windowsReducer(ready, { type: 'fail', id: post.id })).toBe(ready);
  });

  it('FR-33 a body that arrives after the failure still fills the window', () => {
    const s = run(opened(), { type: 'fail', id: post.id }, { type: 'register', id: post.id, title: 'X', meta: null });
    expect(byId(s, post.id)?.status).toBe('ready');
  });

  it('FR-114 notFound replaces the direct entry window of the address with the error dialog', () => {
    const s = run(initialState('/kr/blog/dev/git/no-such-post/'), { type: 'notFound' });
    expect(s.windows.map((w) => w.kind)).toEqual(['error']);
    expect(activeWindow(s)?.id).toBe('error');
  });

  it('FR-114 notFound keeps a single error dialog', () => {
    const s = run(initialState('/kr/nope/'), { type: 'notFound' });
    expect(s.windows.filter((w) => w.kind === 'error')).toHaveLength(1);
  });
});
