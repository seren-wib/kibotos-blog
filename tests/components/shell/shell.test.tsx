import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({
  pathname: '/kr/',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
}));

import { getDictionary } from '../../../src/i18n';
import { Desktop } from '../../../src/shell/Desktop';
import { SettingsMenu } from '../../../src/shell/SettingsMenu';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { StartMenu } from '../../../src/shell/StartMenu';
import { Taskbar } from '../../../src/shell/Taskbar';
import { ThemeMenu } from '../../../src/shell/ThemeMenu';
import { TopBar } from '../../../src/shell/TopBar';
import { Tray } from '../../../src/shell/Tray';
import type { ShellData } from '../../../src/shell/types';
import { WindowManager } from '../../../src/windows/WindowManager';
import { useWindows } from '../../../src/windows/useWindows';
import type { WindowsState } from '../../../src/windows/types';

const data: ShellData = {
  locale: 'kr',
  tree: [
    { key: 'dev', label: 'dev', count: 12, path: '/kr/blog/dev/', children: [{ key: 'git', label: 'git', count: 3, path: '/kr/blog/dev/git/' }] },
    { key: 'cs-fund', label: 'cs-fund', count: 1, path: '/kr/blog/cs-fund/', children: [] },
    { key: 'side-pr', label: 'side-pr', count: 0, path: '/kr/blog/side-pr/', children: [] },
    { key: 'hackathon', label: 'hackathon', count: 4, path: '/kr/blog/hackathon/', children: [] },
  ],
  latest: [],
  totalPosts: 17,
  glossaryCounts: {},
  feeds: [],
  notices: [],
};
const kr = getDictionary('kr');

let probe: { state: WindowsState } = { state: { windows: [], nextZ: 0, phone: false } };
function Probe() {
  const windows = useWindows();
  useEffect(() => {
    probe = windows;
  });
  return null;
}

function setup(ui: ReactNode, pathname = '/kr/posts/', d: ShellData = data) {
  nav.pathname = pathname;
  window.history.replaceState(null, '', pathname);
  return render(
    <ShellProvider data={d}>
      <WindowManager views={{}}>
        {ui}
        <Probe />
      </WindowManager>
    </ShellProvider>,
  );
}

const ids = () => probe.state.windows.map((w) => w.id);
const media = { dark: false, phone: false, listeners: [] as ((e: { matches: boolean }) => void)[] };

beforeEach(() => {
  media.dark = false;
  media.phone = false;
  media.listeners = [];
  window.matchMedia = ((q: string) => ({
    get matches() {
      return q.includes('dark') ? media.dark : q.includes('max-width') ? media.phone : false;
    },
    media: q,
    addEventListener: (_: string, l: (e: { matches: boolean }) => void) => q.includes('dark') && media.listeners.push(l),
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-reading-font');
  document.documentElement.removeAttribute('data-reading-size');
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Desktop', () => {
  it('FR-2, FR-3 shows 8 icon buttons in order with the post count of each top category', () => {
    setup(<Desktop />);
    const icons = screen.getAllByRole('button');
    expect(icons.map((b) => b.dataset.icon)).toEqual([
      'latest', 'glossary', 'playground', 'profile', 'dev', 'cs-fund', 'side-pr', 'hackathon',
    ]);
    expect(icons[0].textContent).toContain(kr.desktop.latest);
    expect(icons[4].textContent).toContain(kr.count.posts(12));
  });

  it('FR-4, FR-5 a click selects one icon and an empty click clears it', () => {
    setup(<Desktop />);
    const [a, b] = screen.getAllByRole('button');
    fireEvent.click(a);
    expect(a.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(a.getAttribute('aria-pressed')).toBe('false');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(document.querySelector('[data-desktop]')!);
    expect(b.getAttribute('aria-pressed')).toBe('false');
  });

  it('FR-6 a double click opens the window', () => {
    setup(<Desktop />);
    fireEvent.doubleClick(screen.getAllByRole('button')[1]);
    expect(ids()).toContain('glossary');
    fireEvent.doubleClick(screen.getAllByRole('button')[4]);
    expect(ids()).toContain('folder:dev');
  });

  it('FR-7 one tap opens the window at phone width', () => {
    media.phone = true;
    setup(<Desktop />);
    fireEvent.click(screen.getAllByRole('button')[3]);
    expect(ids()).toContain('profile');
  });
});

describe('Taskbar', () => {
  it('FR-8 always shows the menu button and the 6 main menu buttons', () => {
    setup(<Taskbar />);
    const bar = screen.getByRole('toolbar', { name: kr.taskbar.label });
    const names = within(bar).getAllByRole('button').map((b) => b.textContent);
    expect(names.slice(0, 7)).toEqual([
      kr.taskbar.menu, kr.taskbar.home, kr.taskbar.posts, kr.taskbar.categories,
      kr.taskbar.glossary, kr.taskbar.playground, kr.taskbar.profile,
    ]);
  });

  it('FR-9, FR-177 adds a button per open window outside the main menu, in open order, with the full name in title', () => {
    setup(<Taskbar />, '/kr/rss/');
    const win = screen.getByRole('button', { name: kr.window.rss });
    expect(win.getAttribute('title')).toBe(kr.window.rss);
    expect(win.dataset.windowId).toBe('rss');
  });

  it('FR-10, FR-11, FR-12 the active window button is pressed and a click goes through taskbarClick', () => {
    setup(<Taskbar />, '/kr/rss/');
    const win = screen.getByRole('button', { name: kr.window.rss });
    expect(win.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(win);
    expect(probe.state.windows.find((w) => w.id === 'rss')!.minimized).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: kr.taskbar.posts }));
    expect(ids()).toContain('posts');
  });

  it('FR-13 the home button minimizes every window', () => {
    setup(<Taskbar />, '/kr/rss/');
    fireEvent.click(screen.getByRole('button', { name: kr.taskbar.home }));
    expect(probe.state.windows.every((w) => w.minimized)).toBe(true);
  });
});

describe('StartMenu', () => {
  it('FR-150, FR-16 the menu items are links in the HTML even while closed', () => {
    setup(<StartMenu open={false} onClose={() => {}} />);
    const hrefs = Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(
      expect.arrayContaining(['/kr/', '/kr/posts/', '/kr/glossary/', '/kr/playground/', '/kr/about/', '/kr/rss/', '/kr/notices/', '/kr/privacy/', '/kr/blog/dev/', '/kr/blog/dev/git/']),
    );
  });

  it('FR-17, FR-18 categories expand on click and choosing one opens its folder window and closes the menu', () => {
    const onClose = vi.fn();
    setup(<StartMenu open onClose={onClose} />);
    const cat = screen.getByRole('menuitem', { name: new RegExp(kr.startMenu.categories) });
    fireEvent.click(cat);
    expect(cat.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: /dev/ }));
    expect(ids()).toContain('folder:dev');
    expect(onClose).toHaveBeenCalled();
  });

  it('FR-19 a pointerdown outside the menu closes it', () => {
    const onClose = vi.fn();
    setup(<StartMenu open onClose={onClose} />);
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Tray', () => {
  it('FR-14, FR-15 fills date and time after mount and redraws at the next minute', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date(2026, 10, 30, 9, 59, 30));
    setup(<Tray />);
    const tray = screen.getByRole('group', { name: kr.taskbar.tray });
    expect(tray.textContent).toContain('2026-11-30');
    expect(tray.textContent).toContain('09:59');
    act(() => vi.advanceTimersByTime(31_000));
    expect(tray.textContent).toContain('10:00');
  });
});

describe('TopBar and menus', () => {
  it('FR-1, FR-82 has the logo link, a search form that opens the search window, settings and the mode menu', () => {
    setup(<TopBar />);
    expect(screen.getByRole('link', { name: kr.topBar.home }).getAttribute('href')).toBe('/kr/');
    const box = screen.getByRole('searchbox', { name: kr.topBar.search });
    fireEvent.change(box, { target: { value: 'git' } });
    fireEvent.submit(box.closest('form')!);
    expect(ids()).toContain('search');
    expect(screen.getByRole('button', { name: kr.topBar.settings })).toBeTruthy();
    expect(screen.getByRole('button', { name: new RegExp(kr.topBar.theme) })).toBeTruthy();
    expect(within(screen.getByRole('banner')).getAllByRole('button')).toHaveLength(2);
  });

  const group = (name: string) => within(screen.getByRole('group', { name }));
  const openSettings = () => fireEvent.click(screen.getByRole('button', { name: kr.topBar.settings }));

  it('FR-102, FR-103 the settings language group lists Korean and English, marks the current one and links the same screen', () => {
    setup(<SettingsMenu />, '/kr/glossary/');
    openSettings();
    const items = group(kr.settings.language).getAllByRole('menuitemradio');
    expect(items.map((i) => i.textContent)).toEqual(['✓ Korean', 'English']);
    expect(items[1].getAttribute('href')).toBe('/en/glossary/');
  });

  it('FR-104 a post with no translation links the home of the other language', () => {
    setup(<SettingsMenu />, '/kr/blog/dev/git/x/');
    act(() => probe.state.windows.length); // the route window registers with no meta yet
    openSettings();
    expect(group(kr.settings.language).getAllByRole('menuitemradio')[1].getAttribute('href')).toBe('/en/');
  });

  it('FR-288 the settings menu has language, font and size groups and stays open after a font pick', () => {
    setup(<SettingsMenu />);
    openSettings();
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
      kr.settings.language,
      kr.settings.font,
      kr.settings.size,
    ]);
    fireEvent.click(group(kr.settings.font).getByRole('menuitemradio', { name: kr.settings.fonts['nanum-gothic'] }));
    fireEvent.click(group(kr.settings.size).getByRole('menuitemradio', { name: kr.settings.sizes['18'] }));
    expect(screen.getByRole('menu', { name: kr.topBar.settings })).toBeTruthy();
  });

  it('FR-289 choosing a font stores it and sets data-reading-font', () => {
    setup(<SettingsMenu />);
    openSettings();
    const fonts = group(kr.settings.font).getAllByRole('menuitemradio');
    expect(fonts.map((f) => f.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false', 'false', 'false']);
    fireEvent.click(group(kr.settings.font).getByRole('menuitemradio', { name: kr.settings.fonts['nanum-myeongjo'] }));
    expect(localStorage.getItem('reading-font')).toBe('nanum-myeongjo');
    expect(document.documentElement.dataset.readingFont).toBe('nanum-myeongjo');
    expect(group(kr.settings.font).getByRole('menuitemradio', { checked: true }).textContent).toBe(
      `✓ ${kr.settings.fonts['nanum-myeongjo']}`,
    );
  });

  it('FR-290 choosing a size stores it and sets data-reading-size', () => {
    setup(<SettingsMenu />);
    openSettings();
    expect(group(kr.settings.size).getByRole('menuitemradio', { checked: true }).textContent).toBe(
      `✓ ${kr.settings.sizes['16']}`,
    );
    fireEvent.click(group(kr.settings.size).getByRole('menuitemradio', { name: kr.settings.sizes['18'] }));
    expect(localStorage.getItem('reading-size')).toBe('18');
    expect(document.documentElement.dataset.readingSize).toBe('18');
  });

  it('FR-107, FR-108 choosing a mode stores it and sets data-theme', () => {
    setup(<ThemeMenu />);
    const button = screen.getByRole('button', { name: new RegExp(kr.topBar.theme) });
    expect(button.textContent).toContain(kr.theme.system);
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('menuitemradio', { name: kr.theme.dark }));
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(button.textContent).toContain(kr.theme.dark);
  });

  it('FR-110 System follows prefers-color-scheme and its changes', () => {
    media.dark = true;
    setup(<ThemeMenu />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    act(() => {
      media.dark = false;
      media.listeners.forEach((l) => l({ matches: false }));
    });
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
