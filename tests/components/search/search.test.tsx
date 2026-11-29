import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { _resetGlossary } from '../../../src/features/glossary/glossaryStore';
import { _resetIndex } from '../../../src/features/search/search';
import { SearchWindow } from '../../../src/features/search/SearchWindow';
import type { SearchIndex } from '../../../src/features/search/types';
import { getDictionary } from '../../../src/i18n';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import type { ShellData } from '../../../src/shell/types';
import { useWindows } from '../../../src/windows/useWindows';
import type { WindowsState } from '../../../src/windows/types';
import { WindowManager } from '../../../src/windows/WindowManager';
import { intersect, nav, observers, shellData, stubMedia, stubObserver } from '../features/harness';

const kr = getDictionary('kr');
const en = getDictionary('en');

const post = (slug: string, title: string, text: string) => ({
  path: `/kr/blog/dev/net/${slug}/`,
  title,
  summary: '',
  text,
});

const krIndex: SearchIndex = {
  posts: [
    post('mesh', 'Mesh VPN', 'Tailscale is a VPN. tailscale up. Then tailscale status.'),
    post('setup', 'Tailscale setup', 'install it once'),
    post('k8s', 'Cluster notes', 'kubernetes runs pods'),
    ...Array.from({ length: 60 }, (_, i) => post(`many-${i}`, `Many ${i}`, `widget number ${i}`)),
  ],
  vocab: ['tailscale', 'kubernetes', 'widget'],
};
const enIndex: SearchIndex = { posts: [{ ...post('en', 'English post', 'tailscale in english'), path: '/en/blog/dev/net/en/' }], vocab: [] };
const names = [
  ['tailscale', 'Tailscale', 't'],
  ['api', 'API', 'a'],
];
const files: Record<string, unknown> = {
  '/data/kr/search.json': krIndex,
  '/data/en/search.json': enIndex,
  '/data/glossary/names.json': names,
};

const fetchMock = vi.fn();
const serve = () =>
  fetchMock.mockImplementation(async (url: string) =>
    url in files ? { ok: true, status: 200, json: async () => files[url] } : { ok: false, status: 404, json: async () => null },
  );
const requested = () => fetchMock.mock.calls.map(([url]) => url as string);

const probe: { state: WindowsState | null; open: (q: string) => void } = { state: null, open: () => {} };
function Probe() {
  const { state, open } = useWindows();
  useEffect(() => {
    probe.state = state;
    probe.open = (q) => open('search', { q });
  });
  return null;
}

/** Renders the window as its address page does, entered at `address`. */
function mount(ui: ReactNode, address = '/kr/search/?q=tailscale', data: ShellData = shellData()) {
  nav.pathname = address.split('?')[0];
  window.history.replaceState(null, '', address);
  return render(
    <ShellProvider data={data}>
      <WindowManager>
        {ui}
        <Probe />
      </WindowManager>
    </ShellProvider>,
  );
}

const tab = (name: RegExp) => screen.getByRole('tab', { name });
const hits = () => document.querySelectorAll('[data-hit]');

beforeEach(() => {
  stubMedia();
  stubObserver();
  _resetIndex();
  _resetGlossary();
  fetchMock.mockReset();
  serve();
  nav.router.push.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('SearchWindow', () => {
  it('FR-82, FR-152 entering /kr/search/?q=tailscale shows the query and its results', async () => {
    mount(<SearchWindow />);
    expect(await screen.findByRole('heading', { name: kr.search.heading('tailscale') })).toBeTruthy();
    expect(await screen.findByText('Mesh VPN')).toBeTruthy();
  });

  it('FR-83 the en screen searches the en index only', async () => {
    mount(<SearchWindow />, '/en/search/?q=tailscale', shellData({ locale: 'en' }));
    expect(await screen.findByText('English post')).toBeTruthy();
    expect(screen.queryByText('Mesh VPN')).toBeNull();
    expect(requested()).toContain('/data/en/search.json');
    expect(requested()).not.toContain('/data/kr/search.json');
  });

  it('FR-84 the post and term tabs show their counts', async () => {
    mount(<SearchWindow />);
    await screen.findByText('Mesh VPN');
    expect(tab(/^글/).textContent).toBe(`${kr.search.posts} (2)`);
    expect(tab(/^용어/).textContent).toBe(`${kr.search.terms} (1)`);
    expect(tab(/^글/).getAttribute('aria-selected')).toBe('true');
  });

  it('FR-85 a post hit shows the title, the address, the body count and the query in mark', async () => {
    mount(<SearchWindow />);
    const title = await screen.findByText('Mesh VPN');
    const hit = title.closest('[data-hit]') as HTMLElement;
    expect(within(hit).getByText('/kr/blog/dev/net/mesh/')).toBeTruthy();
    expect(within(hit).getByText(kr.search.bodyCount(3))).toBeTruthy();
    expect(hit.querySelector('mark')!.textContent).toBe('Tailscale');
  });

  it('FR-86 the term tab lists Tailscale for tail', async () => {
    mount(<SearchWindow />, '/kr/search/?q=tail');
    await screen.findByText('Mesh VPN');
    fireEvent.click(tab(/^용어/));
    expect(screen.getByRole('button', { name: 'Tailscale' })).toBeTruthy();
  });

  it('FR-87 clicking a post hit opens its post window', async () => {
    mount(<SearchWindow />);
    fireEvent.click(await screen.findByText('Mesh VPN'));
    expect(probe.state!.windows.map((w) => w.id)).toContain('post:/kr/blog/dev/net/mesh/');
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/net/mesh/');
  });

  it('FR-88 clicking a term hit opens the glossary window at the term', async () => {
    mount(<SearchWindow />);
    await screen.findByText('Mesh VPN');
    fireEvent.click(tab(/^용어/));
    fireEvent.click(screen.getByRole('button', { name: 'Tailscale' }));
    const glossary = probe.state!.windows.find((w) => w.kind === 'glossary');
    expect(glossary?.path).toBe('/kr/glossary/#tailscale');
  });

  it('FR-89 sixty hits draw 20 rows first, and 20 more when the end comes into view', async () => {
    mount(<SearchWindow />, '/kr/search/?q=widget');
    await screen.findByText('Many 0');
    expect(tab(/^글/).textContent).toBe(`${kr.search.posts} (60)`);
    expect(hits()).toHaveLength(20);
    await waitFor(() => expect(observers.some((o) => o.el.length > 0)).toBe(true));
    act(() => intersect());
    expect(hits()).toHaveLength(40);
  });

  it('FR-90 no result shows the note and the glossary and post list buttons', async () => {
    mount(<SearchWindow />, '/kr/search/?q=qqqqqqqq');
    expect(await screen.findByText(kr.search.none)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: kr.search.inGlossary }));
    expect(probe.state!.windows.some((w) => w.kind === 'glossary')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: kr.search.allPosts }));
    expect(probe.state!.windows.some((w) => w.kind === 'posts')).toBe(true);
  });

  it('FR-91 kubernetse suggests kubernetes, and the suggestion searches again', async () => {
    mount(<SearchWindow />, '/kr/search/?q=kubernetse');
    const suggestion = await screen.findByRole('button', { name: kr.search.didYouMean('kubernetes') });
    fireEvent.click(suggestion);
    expect(await screen.findByText('Cluster notes')).toBeTruthy();
    expect(location.search).toBe('?q=kubernetes');
  });

  it('FR-82 a new query from the top bar replaces the results', async () => {
    mount(<SearchWindow />);
    await screen.findByText('Mesh VPN');
    act(() => probe.open('kubernetes'));
    expect(await screen.findByText('Cluster notes')).toBeTruthy();
    expect(screen.queryByText('Mesh VPN')).toBeNull();
  });

  it('FR-83 an index that does not come shows the failed line, and retry loads it', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => null });
    mount(<SearchWindow />);
    fireEvent.click(await screen.findByRole('button', { name: kr.search.retry }));
    expect(await screen.findByText('Mesh VPN')).toBeTruthy();
  });

  it('FR-82 an empty query asks for a word and fetches nothing', async () => {
    mount(<SearchWindow />, '/kr/search/?q=');
    expect(await screen.findByText(kr.search.empty)).toBeTruthy();
    expect(requested()).toEqual([]);
  });

  it('FR-105 the en screen has its own heading', async () => {
    mount(<SearchWindow />, '/en/search/?q=tailscale', shellData({ locale: 'en' }));
    expect(await screen.findByRole('heading', { name: en.search.heading('tailscale') })).toBeTruthy();
  });
});
