import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import type { PostMeta } from '../../../src/content/types';
import { LatestWindow } from '../../../src/features/latest/LatestWindow';
import { AiChip } from '../../../src/features/posts/AiChip';
import { PostsWindow } from '../../../src/features/posts/PostsWindow';
import { _resetPosts } from '../../../src/features/posts/postsStore';
import { getDictionary } from '../../../src/i18n';
import { meta } from '../../unit/posts/meta';
import { intersect, nav, probe, setup, shellData, stubMedia, stubObserver } from '../features/harness';

const kr = getDictionary('kr');
const en = getDictionary('en');

/** n posts, newest first, the first one written by AI, levels 1, 2, 3, none in turn. */
const many = (n: number): PostMeta[] =>
  Array.from({ length: n }, (_, i) =>
    meta({
      slug: `p${i}`,
      title: `post ${i}`,
      date: `2026-${String(12 - Math.floor(i / 28)).padStart(2, '0')}-${String(28 - (i % 28)).padStart(2, '0')}`,
      level: ([1, 2, 3, null] as const)[i % 4],
      aiGenerated: i === 0,
    }),
  );

const fetchMock = vi.fn();
const respond = (body: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => body });

beforeEach(() => {
  stubMedia();
  stubObserver();
  _resetPosts();
  fetchMock.mockReset();
  nav.router.push.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const bodyRows = () => screen.queryAllByRole('row').filter((r) => r.dataset.path);

describe('AiChip', () => {
  it('FR-173, FR-187 says AI 생성 with the review note as its title (kr)', () => {
    render(<AiChip locale="kr" />);
    const chip = screen.getByText('AI 생성').closest('[data-ai-chip]')!;
    expect(chip.getAttribute('title')).toBe('이 글은 AI가 작성하고 사람이 검토했어요');
  });

  it('FR-173, FR-187 says AI-generated with the review note as its title (en)', () => {
    render(<AiChip locale="en" />);
    const chip = screen.getByText('AI-generated').closest('[data-ai-chip]')!;
    expect(chip.getAttribute('title')).toBe('Written by AI, reviewed by a person');
  });
});

describe('LatestWindow', () => {
  it('FR-36 shows the posts newest first with title, category, level and date columns', () => {
    const posts = many(3);
    setup(<LatestWindow />, shellData({ latest: posts, totalPosts: 3 }));
    const head = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(head).toEqual([kr.postTable.title, kr.postTable.category, kr.postTable.level, kr.postTable.date]);
    expect(bodyRows().map((r) => r.dataset.path)).toEqual(posts.map((p) => p.path));
  });

  it('FR-37 shows the first 50 posts', () => {
    const posts = many(120);
    setup(<LatestWindow />, shellData({ latest: posts.slice(0, 50), totalPosts: 120 }));
    expect(bodyRows()).toHaveLength(50);
  });

  it('FR-38, FR-153 reaching the end loads posts.json with a loading row, then adds 50 more', async () => {
    const posts = many(120);
    let release: (v: unknown) => void = () => {};
    fetchMock.mockReturnValue(new Promise((r) => (release = r)));
    setup(<LatestWindow />, shellData({ latest: posts.slice(0, 50), totalPosts: 120 }));
    act(() => intersect());
    expect(screen.getByText(kr.postTable.loading)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/data/kr/posts.json');
    await act(async () => release({ ok: true, status: 200, json: async () => posts }));
    await waitFor(() => expect(bodyRows()).toHaveLength(100));
    expect(screen.queryByText(kr.postTable.loading)).toBeNull();
    act(() => intersect());
    await waitFor(() => expect(bodyRows()).toHaveLength(120));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('FR-38 a failed load shows the error and a retry button that loads again', async () => {
    const posts = many(60);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => null });
    setup(<LatestWindow />, shellData({ latest: posts.slice(0, 50), totalPosts: 60 }));
    act(() => intersect());
    await screen.findByText(kr.postTable.failed);
    respond(posts);
    fireEvent.click(screen.getByRole('button', { name: kr.postTable.retry }));
    await waitFor(() => expect(bodyRows()).toHaveLength(60));
  });

  it('FR-38 does not load when every post is already shown', () => {
    setup(<LatestWindow />, shellData({ latest: many(3), totalPosts: 3 }));
    act(() => intersect());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('FR-36 says there are no posts yet when there are none', () => {
    setup(<LatestWindow />, shellData());
    expect(screen.getByText(kr.postTable.empty)).toBeTruthy();
  });

  it('FR-41 a row is a link to the post, and a click anywhere on the row opens its window', () => {
    const [post] = many(1);
    setup(<LatestWindow />, shellData({ latest: [post], totalPosts: 1 }));
    const link = within(bodyRows()[0]).getByRole('link');
    expect(link.getAttribute('href')).toBe(post.path);
    fireEvent.click(bodyRows()[0].querySelector('[data-col="date"]')!);
    expect(probe.state.windows.map((w) => w.id)).toContain(`post:${post.path}`);
    expect(nav.router.push).toHaveBeenCalledWith(post.path);
  });

  it('FR-173 only AI posts carry the AI chip, inside the title cell', () => {
    setup(<LatestWindow />, shellData({ latest: many(3), totalPosts: 3 }));
    const chips = bodyRows().map((r) => r.querySelector('[data-col="title"] [data-ai-chip]'));
    expect(chips.map(Boolean)).toEqual([true, false, false]);
  });

  it('DR-7 the level column shows Lv chips and a dash for no level', () => {
    setup(<LatestWindow />, shellData({ latest: many(4), totalPosts: 4 }));
    const levels = bodyRows().map((r) => r.querySelector('[data-col="level"]')!.textContent);
    expect(levels).toEqual(['Lv1', 'Lv2', 'Lv3', '—']);
  });

  it('FR-40 the category and date cells carry the class the phone rule hides', () => {
    setup(<LatestWindow />, shellData({ latest: many(1), totalPosts: 1 }));
    for (const col of ['category', 'date'] as const) {
      expect(screen.getByRole('columnheader', { name: kr.postTable[col] }).classList).toContain('post-table-wide');
      expect(bodyRows()[0].querySelector(`[data-col="${col}"]`)!.classList).toContain('post-table-wide');
    }
  });
});

describe('PostsWindow', () => {
  const posts = [
    meta({ slug: 'git-basics', title: 'Git 기초', date: '2026-11-20', level: 1, order: 0 }),
    meta({ slug: 'git-rebase', title: 'Rebase', date: '2026-11-22', level: 2, order: 1, aiGenerated: true }),
    meta({ slug: 'shell-tips', category: 'linux', date: '2026-11-10', level: 2 }),
    meta({ slug: 'ch10-heap', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-25', study: true, order: 2 }),
    meta({ slug: 'ch2-list', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-15', study: true, order: 1 }),
    meta({ slug: 'ch1-array', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-05', study: true, order: 0 }),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const tree = () => screen.getByRole('tree');
  const slugsShown = () => bodyRows().map((r) => r.dataset.path!.split('/').at(-2));
  const expand = (i: number) => fireEvent.click(within(tree()).getAllByRole('button', { expanded: false })[i]);
  const loaded = () => waitFor(() => expect(bodyRows()).toHaveLength(6));

  it('FR-42 shows the top categories with post counts and loads posts.json', async () => {
    respond(posts);
    setup(<PostsWindow />);
    const parents = within(tree())
      .getAllByRole('treeitem')
      .filter((i) => i.getAttribute('aria-level') === '1');
    expect(parents.map((p) => p.querySelector('[data-label]')!.textContent)).toEqual(['개발', 'CS 기초', '프로젝트', 'notes']);
    expect(parents[0].querySelector('[data-count]')!.textContent).toBe('(3)');
    expect(fetchMock).toHaveBeenCalledWith('/data/kr/posts.json');
    await loaded();
  });

  it('FR-43 top categories start folded', async () => {
    respond(posts);
    setup(<PostsWindow />);
    expect(within(tree()).queryByText('Git')).toBeNull();
    expand(0);
    expect(within(tree()).getByText('Git')).toBeTruthy();
    await loaded();
  });

  it('FR-44 picking a top category or a category shows only its posts', async () => {
    respond(posts);
    setup(<PostsWindow />);
    await loaded();
    fireEvent.click(within(tree()).getByText('개발'));
    expect(slugsShown()).toEqual(['git-rebase', 'git-basics', 'shell-tips']);
    expand(0);
    fireEvent.click(within(tree()).getByText('Git'));
    expect(slugsShown()).toEqual(['git-rebase', 'git-basics']);
    expect(within(tree()).getByText('Git').closest('[role="treeitem"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('FR-45 the level filter keeps only that level, or only study posts', async () => {
    respond(posts);
    setup(<PostsWindow />);
    await loaded();
    fireEvent.change(screen.getByLabelText(kr.postsWindow.level), { target: { value: '2' } });
    expect(slugsShown()).toEqual(['git-rebase', 'shell-tips']);
    fireEvent.change(screen.getByLabelText(kr.postsWindow.level), { target: { value: 'study' } });
    expect(slugsShown()).toEqual(['ch10-heap', 'ch2-list', 'ch1-array']);
  });

  it('FR-46 chapter order is disabled until a category is picked, then sorts by chapter', async () => {
    respond(posts);
    setup(<PostsWindow />);
    await loaded();
    const sort = screen.getByLabelText(kr.postsWindow.sort) as HTMLSelectElement;
    const chapter = () => (sort.querySelector('option[value="chapter"]') as HTMLOptionElement).disabled;
    expect(chapter()).toBe(true);
    fireEvent.change(sort, { target: { value: 'oldest' } });
    expect(slugsShown()[0]).toBe('ch1-array');
    expand(1);
    fireEvent.click(within(tree()).getByText('Data Structures'));
    expect(chapter()).toBe(false);
    fireEvent.change(sort, { target: { value: 'chapter' } });
    expect(slugsShown()).toEqual(['ch1-array', 'ch2-list', 'ch10-heap']);
    fireEvent.click(within(tree()).getByText('CS 기초'));
    expect(sort.value).toBe('newest');
  });

  it('FR-44 says nothing matches when the filter leaves no posts', async () => {
    respond(posts);
    setup(<PostsWindow />);
    await loaded();
    fireEvent.click(within(tree()).getByText('프로젝트'));
    expect(screen.getByText(kr.postsWindow.noMatch)).toBeTruthy();
  });

  it('FR-47, FR-173 rows open the post window and only the AI post carries the chip', async () => {
    respond(posts);
    setup(<PostsWindow />);
    await loaded();
    expect(bodyRows().filter((r) => r.querySelector('[data-ai-chip]'))).toHaveLength(1);
    const rebase = bodyRows().find((r) => r.dataset.path?.includes('git-rebase'))!;
    expect(rebase.querySelector('[data-ai-chip]')).toBeTruthy();
    fireEvent.click(rebase.querySelector('[data-col="level"]')!);
    expect(probe.state.windows.map((w) => w.id)).toContain('post:/kr/blog/dev/git/git-rebase/');
  });

  it('FR-42 a failed load shows the error with a retry button', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => null });
    setup(<PostsWindow />);
    await screen.findByText(kr.postTable.failed);
    respond(posts);
    fireEvent.click(screen.getByRole('button', { name: kr.postTable.retry }));
    await loaded();
  });
});

describe('list window strings', () => {
  it('DR-7 the level column is called 난이도 and Difficulty', () => {
    expect(kr.postTable.level).toBe('난이도');
    expect(en.postTable.level).toBe('Difficulty');
  });
});
