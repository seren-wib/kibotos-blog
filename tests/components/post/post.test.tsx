/* eslint-disable @next/next/no-html-link-for-pages -- the links stand for compiled mdx output, which has plain anchors. */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

// The giscus component is an external iframe; the test only reads the props it gets (STP 1.2).
const giscus = vi.hoisted(() => ({ props: [] as Record<string, unknown>[] }));
vi.mock('@giscus/react', () => ({
  default: (props: Record<string, unknown>) => {
    giscus.props.push(props);
    return <div data-testid="giscus" data-theme={String(props.theme)} />;
  },
}));

import { Comments } from '../../../src/features/post/Comments';
import { CopyButton } from '../../../src/features/post/CopyButton';
import { _resetGlossary } from '../../../src/features/glossary/glossaryStore';
import { TermPopover } from '../../../src/features/post/TermPopover';
import { Toc } from '../../../src/features/post/Toc';
import { getDictionary } from '../../../src/i18n';
import { intersect, observers, probe, setup, stubMedia, stubObserver } from '../features/harness';

const kr = getDictionary('kr');
const fetchMock = vi.fn();

beforeEach(() => {
  stubMedia();
  stubObserver();
  _resetGlossary();
  fetchMock.mockReset();
  giscus.props.length = 0;
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-theme');
});

const headings = [
  { id: 'intro', text: '0. 들어가며', depth: 2 },
  { id: 'commit', text: '1. commit', depth: 2 },
  { id: 'hash', text: '1.1 해시', depth: 3 },
];

/** A post window body with the three headings, the way PostView lays it out. */
function TocPost() {
  return (
    <div className="post">
      <Toc headings={headings} locale="kr" />
      <div className="post-body">
        {headings.map((h) => (
          <h2 key={h.id} id={h.id}>
            {h.text}
          </h2>
        ))}
      </div>
    </div>
  );
}

describe('Toc', () => {
  it('FR-59 lists the body headings in order', () => {
    render(<TocPost />);
    const items = screen.getByRole('navigation', { name: kr.post.toc }).querySelectorAll('a');
    expect([...items].map((a) => a.textContent)).toEqual(['0. 들어가며', '1. commit', '1.1 해시']);
    expect([...items].map((a) => a.getAttribute('href'))).toEqual(['#intro', '#commit', '#hash']);
    expect(items[2].closest('li')).toHaveProperty('dataset.depth', '3');
  });

  it('FR-60 a click scrolls the heading of this window into view, not the address', () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(`${this.closest('.post')?.getAttribute('data-n')}:${this.id}`);
    };
    // Two post windows with the same heading ids: the click stays in its own window.
    render(
      <>
        <div data-n="1">
          <TocPost />
        </div>
        <div data-n="2">
          <TocPost />
        </div>
      </>,
    );
    document.querySelectorAll('.post').forEach((p, i) => p.setAttribute('data-n', String(i + 1)));
    const second = screen.getAllByRole('navigation', { name: kr.post.toc })[1];
    const link = second.querySelector('a[href="#commit"]')!;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(scrolled).toEqual(['2:commit']);
  });

  it('FR-61 highlights only the section being read, watching the window scroll area', () => {
    render(
      <div className="window-body" data-testid="scroll">
        <TocPost />
      </div>,
    );
    const watch = observers.at(-1)!;
    expect(watch.el.map((e) => e.id)).toEqual(['intro', 'commit', 'hash']);
    const at = (id: string) => document.getElementById(id)!;
    act(() =>
      watch.cb(
        [
          { isIntersecting: false, target: at('intro') },
          { isIntersecting: true, target: at('commit') },
        ] as unknown as IntersectionObserverEntry[],
        {} as IntersectionObserver,
      ),
    );
    const current = document.querySelectorAll('.post-toc [aria-current="true"]');
    expect([...current].map((a) => a.textContent)).toEqual(['1. commit']);
  });
});

describe('CopyButton', () => {
  it('FR-63 puts the code of its block on the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(
      <div className="code-block">
        <pre>
          <code>
            <span className="code-line">const answer = 42;{'\n'}</span>
            <span className="code-line">console.log(answer);{'\n'}</span>
          </code>
        </pre>
        <CopyButton labels={kr.post} />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: kr.post.copy }));
    expect(writeText).toHaveBeenCalledWith('const answer = 42;\nconsole.log(answer);');
    expect(await screen.findByRole('button', { name: kr.post.copied })).toBeTruthy();
  });
});

const termBody = () => (
  <TermPopover locale="kr">
    <p>
      Git은{' '}
      <a className="gl" data-term="api" data-letter="a" href="/kr/glossary/#api">
        API
      </a>
      가 아니야. <a href="/kr/blog/dev/git/git-rebase/">다른 글</a>
    </p>
  </TermPopover>
);
const section = [{ slug: 'api', term: 'API', categories: ['web', 'network'], ko: '프로그램끼리 기능을 주고받는 약속.', en: 'A contract.' }];

describe('TermPopover', () => {
  it('FR-69 a term link click opens the popup with name, description of the locale and categories', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => section });
    setup(termBody(), undefined, '/kr/blog/dev/git/git-basics/');
    const link = screen.getByText('API');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    const popup = await screen.findByRole('dialog', { name: 'API' });
    expect(fetchMock).toHaveBeenCalledWith('/data/glossary/a.json');
    expect(popup.textContent).toContain('프로그램끼리 기능을 주고받는 약속.');
    expect(popup.textContent).toContain('web, network');
    expect(screen.getByRole('button', { name: kr.post.openGlossary })).toBeTruthy();

    // The letter file is fetched once.
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    await screen.findByRole('dialog', { name: 'API' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('FR-70 "open in glossary" opens the glossary window at the term', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => section });
    setup(termBody(), undefined, '/kr/blog/dev/git/git-basics/');
    fireEvent.click(screen.getByText('API'));
    fireEvent.click(await screen.findByRole('button', { name: kr.post.openGlossary }));
    await waitFor(() => expect(probe.state.windows.find((w) => w.kind === 'glossary')?.path).toBe('/kr/glossary/#api'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('FR-69 without the letter file the link keeps its own address', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => [] });
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    setup(termBody(), undefined, '/kr/blog/dev/git/git-basics/');
    fireEvent.click(screen.getByText('API'));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/kr/glossary/#api'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('FR-68 other links in the body are left alone', () => {
    setup(termBody(), undefined, '/kr/blog/dev/git/git-basics/');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    screen.getByText('다른 글').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Comments', () => {
  it('FR-73 giscus is not drawn until the comment slot is visible', () => {
    render(<Comments path="/kr/blog/dev/git/git-basics/" locale="kr" />);
    expect(screen.queryByTestId('giscus')).toBeNull();
    act(() => intersect());
    expect(screen.getByTestId('giscus')).toBeTruthy();
  });

  it('FR-72 giscus looks up the post address without the leading slash in the old repo', () => {
    render(<Comments path="/kr/blog/dev/git/git-basics/" locale="kr" />);
    act(() => intersect());
    expect(giscus.props.at(-1)).toMatchObject({
      repo: 'seren-wib/vercel-blog',
      repoId: 'R_kgDOSTRxbg',
      category: 'General',
      categoryId: 'DIC_kwDOSTRxbs4DJktj',
      mapping: 'specific',
      term: 'kr/blog/dev/git/git-basics/',
      lang: 'ko',
      loading: 'lazy',
    });
  });

  it('FR-111 the giscus theme follows the screen mode', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    render(<Comments path="/en/blog/dev/git/git-basics/" locale="en" />);
    act(() => intersect());
    expect(screen.getByTestId('giscus').dataset.theme).toMatch(/\/static\/giscus\/dark\.css$/);
    act(() => document.documentElement.setAttribute('data-theme', 'light'));
    await waitFor(() => expect(screen.getByTestId('giscus').dataset.theme).toMatch(/\/static\/giscus\/light\.css$/));
  });
});
