import { render } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import type { ShellData } from '../../../src/shell/types';
import { useWindows } from '../../../src/windows/useWindows';
import type { WindowAction, WindowsState } from '../../../src/windows/types';
import { WindowManager } from '../../../src/windows/WindowManager';
import { nav } from './nav';

// Shared by the list and folder window tests. Each test file mocks `next/navigation` with
// `navigationMock` from `./nav`, because `vi.mock` has to sit in the test file itself.
export { nav };

export const tree: ShellData['tree'] = [
  {
    key: 'dev',
    label: '개발',
    count: 3,
    path: '/kr/blog/dev/',
    children: [
      { key: 'git', label: 'Git', count: 2, path: '/kr/blog/dev/git/' },
      { key: 'linux', label: 'linux', count: 1, path: '/kr/blog/dev/linux/' },
    ],
  },
  {
    key: 'cs-fundamentals',
    label: 'CS 기초',
    count: 3,
    path: '/kr/blog/cs-fundamentals/',
    children: [
      { key: 'data-structures', label: 'Data Structures', count: 3, path: '/kr/blog/cs-fundamentals/data-structures/' },
      { key: 'os', label: 'Operating Systems', count: 0, path: '/kr/blog/cs-fundamentals/os/' },
    ],
  },
  { key: 'projects', label: '프로젝트', count: 0, path: '/kr/blog/projects/', children: [] },
  { key: 'notes', label: 'notes', count: 0, path: '/kr/blog/notes/', children: [] },
];

export function shellData(over: Partial<ShellData> = {}): ShellData {
  return { locale: 'kr', tree, latest: [], totalPosts: 0, glossaryCounts: {}, feeds: [], notices: [], ...over };
}

export const probe: { state: WindowsState; dispatch: (a: WindowAction) => void } = {
  state: { windows: [], nextZ: 0, phone: false },
  dispatch: () => {},
};
function Probe() {
  const w = useWindows();
  useEffect(() => {
    probe.state = w.state;
    probe.dispatch = w.dispatch;
  });
  return null;
}

export const media = { phone: false };
export function stubMedia() {
  media.phone = false;
  window.matchMedia = ((q: string) => ({
    get matches() {
      return q.includes('max-width') ? media.phone : false;
    },
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

/** Captures IntersectionObserver callbacks so a test can say "the sentinel is visible". */
type Watch = { cb: IntersectionObserverCallback; el: Element[] };
export const observers: Watch[] = [];
export function stubObserver() {
  observers.length = 0;
  class Observer {
    entry: Watch;
    constructor(cb: IntersectionObserverCallback) {
      this.entry = { cb, el: [] };
      observers.push(this.entry);
    }
    observe(el: Element) {
      this.entry.el.push(el);
    }
    unobserve() {}
    disconnect() {
      this.entry.el = [];
    }
  }
  window.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
}
export function intersect() {
  for (const o of [...observers])
    for (const el of o.el)
      o.cb([{ isIntersecting: true, target: el } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
}

export function setup(ui: ReactNode, data: ShellData = shellData(), pathname = '/kr/posts/') {
  nav.pathname = pathname;
  window.history.replaceState(null, '', pathname);
  return render(
    <ShellProvider data={data}>
      <WindowManager>
        {ui}
        <Probe />
      </WindowManager>
    </ShellProvider>,
  );
}
