import { readFileSync } from 'node:fs';
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { LatestWindow } from '../../../src/features/latest/LatestWindow';
import { PostTable } from '../../../src/features/posts/PostTable';
import { PostsWindow } from '../../../src/features/posts/PostsWindow';
import { _resetPosts } from '../../../src/features/posts/postsStore';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { WindowManager } from '../../../src/windows/WindowManager';
import { meta } from '../../unit/posts/meta';
import { setup, shellData, stubMedia, stubObserver } from '../features/harness';

const fetchMock = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 30, 12, 0, 0));
  stubMedia();
  stubObserver();
  _resetPosts();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const bodyRows = () => screen.queryAllByRole('row').filter((r) => r.dataset.path);

describe('NewBadge in PostTable', () => {
  const todayPost = meta({ slug: 'today-post', title: 'Today Post', date: '2026-11-30', aiGenerated: true });
  const oldPost = meta({ slug: 'old-post', title: 'Old Post', date: '2026-11-29' });

  it('FR-147 shows NEW! badge only for posts published today in LatestWindow and hides it the next day', () => {
    setup(<LatestWindow />, shellData({ latest: [todayPost, oldPost], totalPosts: 2 }));
    const rows = bodyRows();
    expect(rows[0].querySelector('[data-new-badge]')?.textContent).toBe('NEW!');
    expect(rows[1].querySelector('[data-new-badge]')).toBeNull();

    // Advance to the next day (00:00:00 on 2026-12-01) so the minute timer ticks over.
    act(() => {
      vi.advanceTimersByTime(12 * 60 * 60 * 1000);
    });
    expect(rows[0].querySelector('[data-new-badge]')).toBeNull();
  });

  it('FR-147 renders NEW! badge after the title link and before the AI chip', () => {
    setup(<LatestWindow />, shellData({ latest: [todayPost], totalPosts: 1 }));
    const cell = bodyRows()[0].querySelector('[data-col="title"]')!;
    const children = [...cell.children];
    const linkIdx = children.findIndex((el) => el.tagName === 'A');
    const newIdx = children.findIndex((el) => el.hasAttribute('data-new-badge'));
    const aiIdx = children.findIndex((el) => el.hasAttribute('data-ai-chip'));
    expect(linkIdx).toBeGreaterThanOrEqual(0);
    expect(newIdx).toBe(linkIdx + 1);
    expect(aiIdx).toBe(newIdx + 1);
  });

  it('FR-147 shows NEW! badge in PostsWindow as well', async () => {
    vi.useRealTimers();
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const post = meta({ slug: 'live-today', title: 'Live Today', date: todayStr });
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => [post, oldPost] });
    setup(<PostsWindow />);
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    expect(bodyRows()[0].querySelector('[data-new-badge]')?.textContent).toBe('NEW!');
    expect(bodyRows()[1].querySelector('[data-new-badge]')).toBeNull();
  });

  it('FR-147 omits NEW! badge from server HTML', () => {
    const html = renderToStaticMarkup(
      <ShellProvider data={shellData({ latest: [todayPost], totalPosts: 1 })}>
        <WindowManager>
          <PostTable posts={[todayPost]} empty="" />
        </WindowManager>
      </ShellProvider>,
    );
    expect(html).not.toContain('data-new-badge');
    expect(html).not.toContain('NEW!');
  });

  it('FR-221, NFR-31 defines two CSS keyframes for NEW! badge and disables animations under reduced motion', () => {
    const postsCss = readFileSync('src/features/posts/posts.css', 'utf8');
    const globalsCss = readFileSync('src/styles/globals.css', 'utf8');
    expect(postsCss).toMatch(/\.new-badge\b/);
    expect(postsCss).toMatch(/@keyframes\s+new-rainbow/);
    expect(postsCss).toMatch(/@keyframes\s+new-bounce/);
    expect(globalsCss).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    expect(globalsCss).toMatch(/animation:\s*none/);
  });
});
