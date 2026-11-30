import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/kr/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { kr } from '../../../src/i18n/kr';
import { SceneProvider } from '../../../src/scene/SceneProvider';
import { Desktop } from '../../../src/shell/Desktop';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { WindowManager } from '../../../src/windows/WindowManager';
import { useWindows } from '../../../src/windows/useWindows';
import { shellData } from '../features/harness';

let probe: ReturnType<typeof useWindows>;
function Probe() {
  const ctx = useWindows();
  useEffect(() => {
    probe = ctx;
  });
  return null;
}

function setup() {
  const labels = { ...kr.window, loading: kr.states.loading, failed: kr.states.failed, retry: kr.states.retry };
  return render(
    <SceneProvider>
      <ShellProvider data={shellData()}>
        <WindowManager views={{}} labels={labels}>
          <Desktop />
          <Probe />
        </WindowManager>
      </ShellProvider>
    </SceneProvider>,
  );
}

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
  });
});

afterEach(cleanup);

describe('Desktop context menus', () => {
  it('FR-145, FR-215 empty desktop right-click prevents default, shows 8 items in order, and closes on outside pointerdown', () => {
    setup();
    const desktop = document.querySelector('[data-desktop]')!;
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 60 });
    fireEvent(desktop, ev);
    expect(ev.defaultPrevented).toBe(true);

    const menu = screen.getByRole('menu', { name: kr.contextMenu.desktop });
    const items = within(menu).getAllByRole('menuitem').map((el) => el.textContent?.replace(/\s*▸$/, '').trim());
    expect(items).toEqual([
      kr.contextMenu.refresh,
      kr.contextMenu.sortIcons,
      kr.contextMenu.showDesktop,
      kr.contextMenu.theme,
      kr.contextMenu.languages,
      kr.contextMenu.notices,
      kr.contextMenu.rss,
      kr.contextMenu.aboutSite,
    ]);
    expect(within(menu).getAllByRole('separator')).toHaveLength(3);

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu', { name: kr.contextMenu.desktop })).toBeNull();
  });

  it('FR-213, FR-214, FR-242, FR-245, FR-246 desktop menu actions run and close the menu', () => {
    setup();
    const desktop = document.querySelector('[data-desktop]')!;

    // Show desktop minimizes all open windows.
    fireEvent.contextMenu(desktop, { clientX: 40, clientY: 40 });
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.showDesktop }));
    expect(probe.state.windows.every((w) => w.minimized)).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();

    // Notices & RSS & Info open their windows.
    fireEvent.contextMenu(desktop, { clientX: 40, clientY: 40 });
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.notices }));
    expect(probe.state.windows.some((w) => w.kind === 'notices')).toBe(true);

    fireEvent.contextMenu(desktop, { clientX: 40, clientY: 40 });
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.rss }));
    expect(probe.state.windows.some((w) => w.kind === 'rss')).toBe(true);

    fireEvent.contextMenu(desktop, { clientX: 40, clientY: 40 });
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.aboutSite }));
    expect(probe.state.windows.some((w) => w.id === 'info:site')).toBe(true);

    // Sort icons by name.
    fireEvent.contextMenu(desktop, { clientX: 40, clientY: 40 });
    fireEvent.click(screen.getByRole('menuitem', { name: new RegExp(kr.contextMenu.sortIcons) }));
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.sortName }));
    const names = Array.from(document.querySelectorAll('.desktop-icon-name')).map((el) => el.textContent ?? '');
    const sorted = [...names].sort((a, b) => new Intl.Collator('ko').compare(a, b));
    expect(names).toEqual(sorted);
  });

  it('FR-146, FR-217, FR-218, FR-219 icon right-click selects icon, shows 3 items, copies link, opens properties', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    setup();

    const icon = document.querySelector('[data-icon="glossary"]')!;
    fireEvent.contextMenu(icon, { clientX: 20, clientY: 20 });
    expect(icon.getAttribute('aria-pressed')).toBe('true');

    const menu = screen.getByRole('menu', { name: kr.contextMenu.icon });
    expect(within(menu).getAllByRole('menuitem').map((el) => el.textContent?.trim())).toEqual([
      kr.contextMenu.open,
      kr.contextMenu.copyLink,
      kr.contextMenu.properties,
    ]);

    fireEvent.click(within(menu).getByRole('menuitem', { name: kr.contextMenu.copyLink }));
    expect(writeText).toHaveBeenCalledWith('https://kibotos.dev/kr/glossary/');

    fireEvent.contextMenu(icon, { clientX: 20, clientY: 20 });
    fireEvent.click(screen.getByRole('menuitem', { name: kr.contextMenu.properties }));
    expect(probe.state.windows.some((w) => w.id === 'info:glossary')).toBe(true);
  });
});
