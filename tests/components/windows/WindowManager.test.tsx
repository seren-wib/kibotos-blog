import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({
  pathname: '/kr/',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
}));

import { ClientWindowRoute } from '../../../src/windows/ClientWindowRoute';
import { RouteWindow } from '../../../src/windows/RouteWindow';
import { useWindows } from '../../../src/windows/useWindows';
import { WindowLink } from '../../../src/windows/WindowLink';
import { WindowManager } from '../../../src/windows/WindowManager';
import type { WindowState } from '../../../src/windows/types';

const frames = () => Array.from(document.querySelectorAll<HTMLElement>('[data-window-id]'));
const frame = (id: string) => document.querySelector<HTMLElement>(`[data-window-id="${CSS.escape(id)}"]`)!;
const button = (id: string, label: string) =>
  frame(id).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

function View({ window }: { window: WindowState }) {
  return <p data-testid={`view-${window.kind}`}>{window.kind} body</p>;
}
const views = { latest: View, glossary: View, categories: View, posts: View, rss: View };

function setup(pathname: string, children?: ReactNode, slot?: ReactNode) {
  nav.pathname = pathname;
  window.history.replaceState(null, '', pathname);
  return render(
    <WindowManager views={views} windowSlot={slot}>
      {children}
    </WindowManager>,
  );
}

beforeEach(() => {
  nav.router.push.mockReset();
  nav.router.replace.mockReset();
  nav.router.prefetch.mockReset();
});
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.busy;
});

describe('WindowFrame', () => {
  it('FR-21 WindowFrame has a title and three buttons', () => {
    setup('/kr/');
    expect(frames()).toHaveLength(3);
    for (const f of frames()) {
      expect(f.querySelector('h2')?.textContent).toMatch(/^window\./);
      const labels = Array.from(f.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
      expect(labels).toEqual(['Minimize', 'Maximize', 'Close']);
    }
  });

  it('FR-23 the minimize button hides the window and keeps it', () => {
    setup('/kr/');
    fireEvent.click(button('glossary', 'Minimize'));
    expect(frame('glossary').hidden).toBe(true);
    expect(frames()).toHaveLength(3);
  });

  it('FR-24, FR-25 the maximize button toggles maximize and restores the place', () => {
    setup('/kr/');
    const before = frame('glossary').style.cssText;
    fireEvent.click(button('glossary', 'Maximize'));
    expect(frame('glossary').dataset.maximized).toBe('true');
    fireEvent.click(button('glossary', 'Restore'));
    expect(frame('glossary').dataset.maximized).toBe('false');
    expect(frame('glossary').style.cssText.replace(/z-index: \d+;?/, '')).toBe(before.replace(/z-index: \d+;?/, ''));
  });

  it('FR-26 double-clicking the title bar toggles maximize', () => {
    setup('/kr/');
    const bar = frame('latest').querySelector('[data-title-bar]')!;
    fireEvent.doubleClick(bar);
    expect(frame('latest').dataset.maximized).toBe('true');
    fireEvent.doubleClick(bar);
    expect(frame('latest').dataset.maximized).toBe('false');
  });

  it('FR-27 the close button removes the window', () => {
    setup('/kr/');
    fireEvent.click(button('categories', 'Close'));
    expect(frames().map((f) => f.dataset.windowId).sort()).toEqual(['glossary', 'latest']);
  });

  it('FR-28 clicking a window makes only that window active', () => {
    setup('/kr/');
    fireEvent.pointerDown(frame('latest'));
    expect(frames().filter((f) => f.dataset.active === 'true').map((f) => f.dataset.windowId)).toEqual(['latest']);
    fireEvent.pointerDown(frame('glossary'));
    expect(frames().filter((f) => f.dataset.active === 'true').map((f) => f.dataset.windowId)).toEqual(['glossary']);
  });

  it('FR-22 dragging the title bar moves the window by the drag distance', () => {
    setup('/kr/');
    const left = parseFloat(frame('glossary').style.left);
    const top = parseFloat(frame('glossary').style.top);
    const bar = frame('glossary').querySelector('[data-title-bar]')!;
    fireEvent.pointerDown(bar, { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 110, clientY: 60, pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: 110, clientY: 60, pointerId: 1 });
    expect(parseFloat(frame('glossary').style.left)).toBe(left + 100);
    expect(parseFloat(frame('glossary').style.top)).toBe(top + 50);
  });

  it('FR-30 the home windows carry the default window mark', () => {
    setup('/kr/');
    expect(frames().every((f) => f.hasAttribute('data-default-window'))).toBe(true);
  });

  it('FR-114 the error window is a dialog frame with only the close button', () => {
    setup('/kr/nope/');
    expect(frame('error').dataset.dialog).toBe('');
    const labels = Array.from(frame('error').querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Close']);
    fireEvent.doubleClick(frame('error').querySelector('[data-title-bar]')!);
    expect(frame('error').dataset.maximized).toBe('false');
  });

  it('FR-29 client windows draw their view from the views table', () => {
    setup('/kr/');
    expect(screen.getByTestId('view-glossary').textContent).toBe('glossary body');
  });
});

describe('opening windows', () => {
  it('FR-33, FR-112 WindowLink opens a loading window and pushes through the router', () => {
    setup(
      '/kr/',
      <WindowLink href="/kr/blog/dev/git/x/" windowTitle="X">
        X
      </WindowLink>,
    );
    fireEvent.click(screen.getByText('X', { selector: 'a' }));
    const id = 'post:/kr/blog/dev/git/x/';
    expect(frame(id).dataset.status).toBe('loading');
    expect(frame(id).querySelector('[data-loading]')).not.toBeNull();
    expect(frame(id).querySelector('h2')?.textContent).toBe('X');
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/git/x/');
  });

  it('FR-113 the document is busy while a window is loading', () => {
    setup('/kr/', <WindowLink href="/kr/blog/dev/git/x/">X</WindowLink>);
    expect(document.documentElement.dataset.busy).toBeUndefined();
    fireEvent.click(screen.getByText('X'));
    expect(document.documentElement.dataset.busy).toBe('');
  });

  it('FR-41 WindowLink is a plain link with the address and prefetches on pointer enter', () => {
    setup('/kr/', <WindowLink href="/kr/blog/dev/git/x/">X</WindowLink>);
    const a = screen.getByText('X');
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('/kr/blog/dev/git/x/');
    fireEvent.pointerEnter(a);
    expect(nav.router.prefetch).toHaveBeenCalledWith('/kr/blog/dev/git/x/');
  });

  it('FR-151 useWindows open of a client window changes the address without the router', () => {
    function Opener() {
      const { open } = useWindows();
      return <button onClick={() => open('posts')}>open posts</button>;
    }
    setup('/kr/', <Opener />);
    fireEvent.click(screen.getByText('open posts'));
    expect(frame('posts').dataset.status).toBe('ready');
    expect(window.location.pathname).toBe('/kr/posts/');
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it('FR-33 RouteWindow in the slot hands its body to the window and draws nothing itself', () => {
    const slot = (
      <RouteWindow path="/kr/blog/dev/git/x/" title="Post X" meta={{ hasTranslation: false }}>
        <article>post body</article>
      </RouteWindow>
    );
    setup('/kr/', <WindowLink href="/kr/blog/dev/git/x/">X</WindowLink>, slot);
    fireEvent.click(screen.getByText('X'));
    const id = 'post:/kr/blog/dev/git/x/';
    expect(frame(id).dataset.status).toBe('ready');
    expect(frame(id).querySelector('h2')?.textContent).toBe('Post X');
    expect(frame(id).querySelector('article')?.textContent).toBe('post body');
    expect(document.querySelectorAll('article')).toHaveLength(1);
  });

  it('FR-6 useWindows throws outside WindowManager', () => {
    function Bare() {
      useWindows();
      return null;
    }
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Bare />)).toThrow();
  });
});

describe('load failure', () => {
  const id = 'post:/kr/blog/dev/git/x/';
  const openLate = () => {
    nav.pathname = '/kr/';
    window.history.replaceState(null, '', '/kr/');
    render(
      <WindowManager views={views} loadTimeoutMs={1000}>
        <WindowLink href="/kr/blog/dev/git/x/" windowTitle="X">
          X
        </WindowLink>
      </WindowManager>,
    );
    fireEvent.click(screen.getByText('X', { selector: 'a' }));
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('FR-33 a route window whose body does not arrive in time shows the fetch error and stays open', () => {
    openLate();
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(frame(id).dataset.status).toBe('loading');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(frame(id).dataset.status).toBe('error');
    expect(frame(id).querySelector('[data-loading]')).toBeNull();
    expect(frame(id).querySelector('[role="alert"]')?.textContent).toContain('Could not load');
    expect(frame(id).querySelector('h2')?.textContent).toBe('X');
  });

  it('FR-113 a failed window does not keep the document busy', () => {
    openLate();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(document.documentElement.dataset.busy).toBeUndefined();
  });

  it('FR-33 retry asks the router for the window body again and shows the loading pane', () => {
    openLate();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.click(within(frame(id)).getByRole('button', { name: 'Try again' }));
    expect(frame(id).dataset.status).toBe('loading');
    expect(nav.router.push).toHaveBeenCalledTimes(2);
    expect(nav.router.push).toHaveBeenLastCalledWith('/kr/blog/dev/git/x/');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(frame(id).dataset.status).toBe('error');
  });

  it('FR-33 a body that arrives before the timeout cancels the failure', () => {
    nav.pathname = '/kr/';
    window.history.replaceState(null, '', '/kr/');
    const slot = (
      <RouteWindow path="/kr/blog/dev/git/x/" title="Post X">
        <article>post body</article>
      </RouteWindow>
    );
    render(
      <WindowManager views={views} windowSlot={slot} loadTimeoutMs={1000}>
        <WindowLink href="/kr/blog/dev/git/x/">X</WindowLink>
      </WindowManager>,
    );
    fireEvent.click(screen.getByText('X', { selector: 'a' }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(frame(id).dataset.status).toBe('ready');
  });
});

describe('direct entry', () => {
  it('FR-35, FR-119 RouteWindow on direct entry draws the window frame and body in place, maximized', () => {
    setup(
      '/kr/blog/dev/git/x/',
      <RouteWindow entry path="/kr/blog/dev/git/x/" title="Post X" meta={{ hasTranslation: true }}>
        <article>post body</article>
      </RouteWindow>,
    );
    expect(frames()).toHaveLength(1);
    const id = 'post:/kr/blog/dev/git/x/';
    expect(frame(id).dataset.maximized).toBe('true');
    expect(frame(id).querySelector('h2')?.textContent).toBe('Post X');
    expect(frame(id).querySelector('article')?.textContent).toBe('post body');
  });

  it('FR-54, FR-154 a folder window entered directly shows the body of the folder it moved to', () => {
    function Mover() {
      const { dispatch } = useWindows();
      const move = (path: string, title: string) => dispatch({ type: 'navigateFolder', id: 'folder:dev', path, title });
      return (
        <>
          <button onClick={() => move('/kr/blog/dev/git/', 'Git')}>in</button>
          <button onClick={() => move('/kr/blog/dev/', 'Dev')}>up</button>
        </>
      );
    }
    setup(
      '/kr/blog/dev/',
      <>
        <RouteWindow entry path="/kr/blog/dev/" title="Dev">
          <p>dev body</p>
        </RouteWindow>
        <Mover />
      </>,
      <RouteWindow path="/kr/blog/dev/git/" title="Git">
        <p>git body</p>
      </RouteWindow>,
    );
    expect(frame('folder:dev').textContent).toContain('dev body');
    fireEvent.click(screen.getByText('in'));
    expect(frame('folder:dev').textContent).toContain('git body');
    expect(frame('folder:dev').querySelector('h2')?.textContent).toBe('Git');
    fireEvent.click(screen.getByText('up'));
    expect(frame('folder:dev').textContent).toContain('dev body');
    expect(frames()).toHaveLength(1);
  });

  it('FR-152, FR-101 ClientWindowRoute draws the client window first state in place', () => {
    setup(
      '/kr/glossary/',
      <ClientWindowRoute kind="glossary">
        <p>glossary first state</p>
      </ClientWindowRoute>,
    );
    expect(frames()).toHaveLength(1);
    expect(frame('glossary').dataset.maximized).toBe('true');
    expect(frame('glossary').textContent).toContain('glossary first state');
  });

  it('FR-34 back after opening a client window closes it', () => {
    function Opener() {
      const { open } = useWindows();
      return <button onClick={() => open('rss')}>open rss</button>;
    }
    setup('/kr/', <Opener />);
    fireEvent.click(screen.getByText('open rss'));
    expect(frame('rss')).not.toBeNull();
    act(() => {
      window.history.replaceState(null, '', '/kr/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(document.querySelector('[data-window-id="rss"]')).toBeNull();
  });
});
