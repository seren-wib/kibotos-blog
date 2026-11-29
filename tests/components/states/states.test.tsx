import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { ErrorDialog } from '../../../src/features/states/ErrorDialog';
import { FetchError } from '../../../src/features/states/FetchError';
import { LoadingPane } from '../../../src/features/states/LoadingPane';
import { NotFound } from '../../../src/features/states/NotFound';
import { views } from '../../../src/features/views';
import { getDictionary } from '../../../src/i18n';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { ShellWindows } from '../../../src/shell/ShellWindows';
import { WindowLink } from '../../../src/windows/WindowLink';
import { LOAD_TIMEOUT_MS, WindowManager } from '../../../src/windows/WindowManager';
import { nav, shellData, stubMedia } from '../features/harness';

const kr = getDictionary('kr');
const en = getDictionary('en');
const frame = (id: string) => document.querySelector<HTMLElement>(`[data-window-id="${CSS.escape(id)}"]`);
const ids = () => Array.from(document.querySelectorAll<HTMLElement>('[data-window-id]')).map((f) => f.dataset.windowId);

function shell(pathname: string, ui?: ReactNode, locale: 'kr' | 'en' = 'kr') {
  nav.pathname = pathname;
  window.history.replaceState(null, '', pathname);
  return render(
    <ShellProvider data={shellData({ locale })}>
      <WindowManager views={{ error: ErrorDialog, posts: () => <p>posts body</p> }}>{ui}</WindowManager>
    </ShellProvider>,
  );
}

beforeEach(() => {
  stubMedia();
  nav.router.push.mockReset();
});
afterEach(() => {
  cleanup();
});

describe('LoadingPane', () => {
  it('FR-112 LoadingPane draws the hourglass, the progress bar and the label', () => {
    render(<LoadingPane label={kr.states.loading} />);
    const pane = screen.getByRole('status');
    expect(pane.querySelector('svg')).not.toBeNull();
    expect(pane.querySelector('.loading-progress > span')).not.toBeNull();
    expect(pane.textContent).toBe('서버에서 받아 오고 있어요');
  });
});

describe('FetchError', () => {
  it('FR-33 FetchError shows the message and a retry button that calls back', () => {
    const onRetry = vi.fn();
    render(<FetchError message={kr.states.failed} retry={kr.states.retry} onRetry={onRetry} />);
    const box = screen.getByRole('alert');
    expect(box.textContent).toContain('받아 오지 못했어요');
    fireEvent.click(within(box).getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('FR-153 inline FetchError gives only the text and the button for a row the window draws', () => {
    const { container } = render(
      <p>
        <FetchError inline message="failed" retry="retry" />
      </p>,
    );
    expect(container.querySelector('p')?.textContent).toBe('failed retry');
    expect(container.querySelector('p > button.list-button')).not.toBeNull();
  });
});

describe('ErrorDialog', () => {
  it('FR-114 the error dialog shows the requested address', () => {
    shell('/kr/does-not-exist/');
    const dialog = within(frame('error')!).getByRole('alertdialog');
    expect(dialog.textContent).toContain(kr.states.notFound);
    expect(dialog.querySelector('[data-field="path"]')?.textContent).toBe('/kr/does-not-exist/');
    expect(dialog.querySelector('.error-icon')).not.toBeNull();
  });

  it('FR-115 OK is a link to the home of the language', () => {
    shell('/en/nope/', undefined, 'en');
    const ok = within(frame('error')!).getByRole('link', { name: en.states.ok });
    expect(ok.getAttribute('href')).toBe('/en/');
  });

  it('FR-116 the post list button closes the error dialog and opens the post list window', () => {
    shell('/kr/does-not-exist/');
    fireEvent.click(within(frame('error')!).getByRole('button', { name: kr.states.posts }));
    expect(ids()).toEqual(['posts']);
    expect(frame('posts')?.textContent).toContain('posts body');
    expect(window.location.pathname).toBe('/kr/posts/');
  });

  it('FR-115, FR-116 without the window manager both buttons are links of the language of the address', () => {
    window.history.replaceState(null, '', '/en/nope.php');
    render(<ErrorDialog />);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain(en.states.notFound);
    expect(dialog.querySelector('[data-field="path"]')?.textContent).toBe('/en/nope.php');
    expect(within(dialog).getByRole('link', { name: en.states.ok }).getAttribute('href')).toBe('/en/');
    expect(within(dialog).getByRole('link', { name: en.states.posts }).getAttribute('href')).toBe('/en/posts/');
  });

  it('FR-114 views registers the error dialog as the error window body', () => {
    expect(views.error).toBe(ErrorDialog);
  });
});

describe('NotFound', () => {
  it('FR-114 not found on a post address replaces the direct entry window with the error dialog', () => {
    shell('/kr/blog/dev/git/no-such-post/', <NotFound />);
    expect(ids()).toEqual(['error']);
    expect(within(frame('error')!).getByRole('alertdialog')).toBeTruthy();
  });

  it('FR-114 not found on an unknown address keeps the one error dialog', () => {
    shell('/kr/nope/', <NotFound />);
    expect(ids()).toEqual(['error']);
  });
});

describe('ShellWindows', () => {
  it('NFR-32 ShellWindows hands the dictionary frame labels and window titles to the frames', () => {
    nav.pathname = '/kr/';
    window.history.replaceState(null, '', '/kr/');
    render(
      <ShellProvider data={shellData()}>
        <ShellWindows>{null}</ShellWindows>
      </ShellProvider>,
    );
    const latest = frame('latest')!;
    expect(latest.querySelector('h2')?.textContent).toBe(kr.window.latest);
    const labels = Array.from(latest.querySelectorAll('button.window-button')).map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual([kr.window.minimize, kr.window.maximize, kr.window.close]);
  });

  it('FR-112 ShellWindows gives the loading pane and the fetch error their dictionary strings', () => {
    nav.pathname = '/kr/';
    window.history.replaceState(null, '', '/kr/');
    vi.useFakeTimers();
    try {
      render(
        <ShellProvider data={shellData()}>
          <ShellWindows>
            <WindowLink href="/kr/blog/dev/git/x/" windowTitle="X">
              X
            </WindowLink>
          </ShellWindows>
        </ShellProvider>,
      );
      fireEvent.click(screen.getByText('X', { selector: 'a' }));
      const id = 'post:/kr/blog/dev/git/x/';
      expect(frame(id)?.querySelector('[role="status"]')?.textContent).toBe(kr.states.loading);
      act(() => {
        vi.advanceTimersByTime(LOAD_TIMEOUT_MS);
      });
      const alert = frame(id)!.querySelector('[role="alert"]')!;
      expect(alert.textContent).toContain(kr.states.failed);
      expect(within(alert as HTMLElement).getByRole('button').textContent).toBe(kr.states.retry);
    } finally {
      vi.useRealTimers();
    }
  });
});
