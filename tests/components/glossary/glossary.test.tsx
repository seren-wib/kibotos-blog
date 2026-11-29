import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { GlossaryWindow } from '../../../src/features/glossary/GlossaryWindow';
import { _resetGlossary, loadLetter } from '../../../src/features/glossary/glossaryStore';
import { getDictionary } from '../../../src/i18n';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import type { ShellData } from '../../../src/shell/types';
import { useWindows } from '../../../src/windows/useWindows';
import { WindowManager } from '../../../src/windows/WindowManager';
import { nav, shellData, stubMedia } from '../features/harness';

const kr = getDictionary('kr');

const files: Record<string, unknown> = {
  '/data/glossary/a.json': [
    { slug: 'api', term: 'API', categories: ['web'], ko: '응용 프로그램 인터페이스', en: 'Application programming interface' },
    { slug: 'array', term: 'Array', categories: ['data-structures', 'c'], ko: '배열', en: 'A list in one block of memory' },
  ],
  '/data/glossary/t.json': [
    { slug: 'tailscale', term: 'Tailscale', categories: ['network'], ko: 'WireGuard 기반 mesh VPN.', en: 'A mesh VPN built on WireGuard.' },
  ],
  '/data/glossary/names.json': [
    ['api', 'API', 'a'],
    ['array', 'Array', 'a'],
    ['tailscale', 'Tailscale', 't'],
  ],
};
const counts = { a: 2, t: 1, '0-9': 0 };

const fetchMock = vi.fn();
const serve = () =>
  fetchMock.mockImplementation(async (url: string) =>
    url in files ? { ok: true, status: 200, json: async () => files[url] } : { ok: false, status: 404, json: async () => null },
  );
const requested = () => fetchMock.mock.calls.map(([url]) => url as string);

let opener: (term?: string) => void = () => {};
function Opener() {
  const { open } = useWindows();
  useEffect(() => {
    opener = (term) => open('glossary', term ? { term } : undefined);
  });
  return null;
}

/** Renders the window as its address page does; `address` may carry a hash. */
function mount(ui: ReactNode, address = '/kr/glossary/', data: ShellData = shellData({ glossaryCounts: counts })) {
  nav.pathname = address.split('#')[0];
  window.history.replaceState(null, '', address);
  return render(
    <ShellProvider data={data}>
      <WindowManager>
        {ui}
        <Opener />
      </WindowManager>
    </ShellProvider>,
  );
}

const header = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label} \\(\\d+\\)$`) });
/** The term element once it is drawn. */
const drawn = (id: string) =>
  waitFor(() => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`#${id} is not drawn`);
    return el;
  });
const section = (letter: string) => document.querySelector(`[data-letter="${letter}"]`) as HTMLElement;

beforeEach(() => {
  stubMedia();
  _resetGlossary();
  fetchMock.mockReset();
  serve();
  vi.stubGlobal('fetch', fetchMock);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('GlossaryWindow', () => {
  it('FR-74 shows a section for 0-9 and each of A to Z with its term count', () => {
    mount(<GlossaryWindow />);
    const heads = screen.getAllByRole('button', { name: /\(\d+\)$/ }).map((b) => b.textContent);
    expect(heads).toHaveLength(27);
    expect(heads[0]).toBe('0-9 (0)');
    expect(heads[1]).toBe('A (2)');
    expect(heads).toContain('T (1)');
    expect(heads).toContain('Z (0)');
  });

  it('FR-75 opening the window requests no letter file', () => {
    mount(<GlossaryWindow />);
    expect(requested()).toEqual([]);
  });

  it('FR-76 expanding A shows a loading line, requests only a.json and shows the A terms', async () => {
    let release: () => void = () => {};
    fetchMock.mockImplementationOnce(
      (url: string) =>
        new Promise((r) => (release = () => r({ ok: true, status: 200, json: async () => files[url] }))),
    );
    mount(<GlossaryWindow />);
    fireEvent.click(header('A'));
    expect(within(section('a')).getByRole('status').textContent).toBe(kr.glossary.loading);
    await act(async () => release());
    expect(requested()).toEqual(['/data/glossary/a.json']);
    expect(within(section('a')).getAllByRole('listitem').map((li) => li.id)).toEqual(['api', 'array']);
    expect(header('A').getAttribute('aria-expanded')).toBe('true');
  });

  it('FR-77 clicking an expanded section collapses it', async () => {
    mount(<GlossaryWindow />);
    fireEvent.click(header('A'));
    await screen.findByText('API');
    fireEvent.click(header('A'));
    expect(screen.queryByText('API')).toBeNull();
    expect(header('A').getAttribute('aria-expanded')).toBe('false');
  });

  it('FR-78 a term shows its name, the Korean description and its categories on the kr screen', async () => {
    mount(<GlossaryWindow />);
    fireEvent.click(header('A'));
    const entry = await drawn('array');
    expect(entry.querySelector('strong')!.textContent).toBe('Array');
    expect(within(entry).getByText('배열')).toBeTruthy();
    expect([...entry.querySelectorAll('[data-category]')].map((c) => c.textContent)).toEqual(['data-structures', 'c']);
  });

  it('FR-78 the en screen shows the English description', async () => {
    mount(<GlossaryWindow />, '/en/glossary/', shellData({ locale: 'en', glossaryCounts: counts }));
    fireEvent.click(header('A'));
    expect(await screen.findByText('A list in one block of memory')).toBeTruthy();
    expect(screen.queryByText('배열')).toBeNull();
  });

  it('FR-76 a letter file that does not come shows the failed line, and retry loads it', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => null });
    mount(<GlossaryWindow />);
    fireEvent.click(header('T'));
    const retry = await within(section('t')).findByRole('button', { name: kr.glossary.retry });
    expect(within(section('t')).getByText(kr.glossary.failed)).toBeTruthy();
    fireEvent.click(retry);
    expect(await screen.findByText('Tailscale')).toBeTruthy();
  });

  it('FR-79 the find box finds Tailscale from tailscale, and a click goes to the term', async () => {
    mount(<GlossaryWindow />);
    fireEvent.change(screen.getByRole('searchbox', { name: kr.glossary.find }), { target: { value: 'tailscale' } });
    const found = await screen.findByRole('button', { name: 'Tailscale' });
    expect(requested()).toEqual(['/data/glossary/names.json']);
    fireEvent.click(found);
    const entry = await drawn('tailscale');
    expect(entry.scrollIntoView).toHaveBeenCalled();
    await waitFor(() => expect(entry.dataset.highlight).toBeDefined());
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });

  it('FR-79 a word no term holds says there is no such term', async () => {
    mount(<GlossaryWindow />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(await screen.findByText(kr.glossary.noMatch)).toBeTruthy();
  });

  it('FR-79 clearing the find box brings the letter sections back', async () => {
    mount(<GlossaryWindow />);
    const box = screen.getByRole('searchbox');
    fireEvent.change(box, { target: { value: 'api' } });
    await screen.findByRole('button', { name: 'API' });
    fireEvent.change(box, { target: { value: '' } });
    expect(header('A')).toBeTruthy();
  });

  it('FR-80 entering /kr/glossary/#tailscale expands T and shows Tailscale', async () => {
    mount(<GlossaryWindow />, '/kr/glossary/#tailscale');
    const entry = await drawn('tailscale');
    expect(header('T').getAttribute('aria-expanded')).toBe('true');
    expect(entry.scrollIntoView).toHaveBeenCalled();
    expect(requested()).toEqual(['/data/glossary/names.json', '/data/glossary/t.json']);
  });

  it('FR-80 an unknown slug opens the window with no section expanded', async () => {
    mount(<GlossaryWindow />, '/kr/glossary/#nope');
    await waitFor(() => expect(requested()).toEqual(['/data/glossary/names.json']));
    expect(screen.queryAllByRole('button', { expanded: true })).toEqual([]);
  });

  it('FR-70, FR-88 opening at a term whose letter file is loaded needs no names.json', async () => {
    await loadLetter('t');
    fetchMock.mockClear();
    mount(<GlossaryWindow />);
    act(() => opener('tailscale'));
    await waitFor(() => expect(document.getElementById('tailscale')).not.toBeNull());
    expect(requested()).toEqual([]);
  });
});
