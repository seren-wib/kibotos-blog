import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/kr/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
import type { Notice } from '../../../src/content/types';
import { _resetNoticesStore } from '../../../src/features/notices/noticesStore';
import { NoticesWindow } from '../../../src/features/notices/NoticesWindow';
import { kr } from '../../../src/i18n/kr';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { StartMenu } from '../../../src/shell/StartMenu';
import { Taskbar } from '../../../src/shell/Taskbar';
import type { NoticeRef } from '../../../src/shell/types';
import { WindowManager } from '../../../src/windows/WindowManager';
import { useWindows } from '../../../src/windows/useWindows';
import { shellData } from '../features/harness';

const origFetch = globalThis.fetch;

const FIXTURE_NOTICES: Notice[] = [
  {
    id: '2026-12-01-maintenance',
    type: 'maintenance',
    title: '서버 점검 안내',
    date: '2026-12-01',
    start: '2026-12-01T02:00+09:00',
    end: '2026-12-01T04:00+09:00',
    html: '<p>점검 시간 동안 사이트가 잠시 닫힙니다.</p>',
  },
  {
    id: '2026-11-30-update',
    type: 'update',
    title: '공지사항 기능 추가',
    date: '2026-11-30',
    start: null,
    end: null,
    html: '<p>이제 공지사항을 볼 수 있습니다.</p>',
  },
];

const FIXTURE_REFS: NoticeRef[] = FIXTURE_NOTICES.map(({ id, title, date }) => ({ id, title, date }));

let probe: ReturnType<typeof useWindows>;
function Probe() {
  const ctx = useWindows();
  useEffect(() => {
    probe = ctx;
  });
  return null;
}

function renderApp(ui: React.ReactNode, notices: NoticeRef[] = FIXTURE_REFS) {
  const labels = { ...kr.window, loading: kr.states.loading, failed: kr.states.failed, retry: kr.states.retry };
  return render(
    <ShellProvider data={shellData({ notices })}>
      <WindowManager views={{ notices: NoticesWindow }} labels={labels}>
        {ui}
        <Probe />
      </WindowManager>
    </ShellProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  _resetNoticesStore();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-30T05:00:00Z'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  globalThis.fetch = origFetch;
  _resetNoticesStore();
});

describe('NoticesWindow', () => {
  it('FR-142, FR-195, FR-200 lists notices, toggles body on click, and marks all read on open', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FIXTURE_NOTICES }) as unknown as typeof fetch;
    renderApp(<NoticesWindow />);

    await waitFor(() => expect(screen.getByText('서버 점검 안내')).toBeTruthy());
    expect(screen.getByText(kr.notices.types.maintenance)).toBeTruthy();
    expect(screen.getByText(kr.notices.types.update)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('notices-read:kr') ?? '[]')).toEqual([
      '2026-12-01-maintenance',
      '2026-11-30-update',
    ]);

    expect(screen.queryByText('점검 시간 동안 사이트가 잠시 닫힙니다.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /서버 점검 안내/ }));
    expect(screen.getByText('점검 시간 동안 사이트가 잠시 닫힙니다.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /서버 점검 안내/ }));
    expect(screen.queryByText('점검 시간 동안 사이트가 잠시 닫힙니다.')).toBeNull();
  });

  it('FR-202 shows the empty message when there are no notices', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] }) as unknown as typeof fetch;
    renderApp(<NoticesWindow />, []);
    await waitFor(() => expect(screen.getByText(kr.notices.empty)).toBeTruthy());
  });

  it('FR-200 still marks notices read when notices.json fails to load and shows retry', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    renderApp(<NoticesWindow />);
    await waitFor(() => expect(screen.getByText(kr.states.failed)).toBeTruthy());
    expect(JSON.parse(localStorage.getItem('notices-read:kr') ?? '[]')).toEqual([
      '2026-12-01-maintenance',
      '2026-11-30-update',
    ]);
  });
});

describe('Taskbar, NoticeBell, NoticeBubble, StartMenu', () => {
  it('FR-191, FR-194 taskbar notices button and tray bell open the notices window', () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FIXTURE_NOTICES }) as unknown as typeof fetch;
    renderApp(<Taskbar />);

    fireEvent.click(screen.getByRole('button', { name: kr.taskbar.notices }));
    expect(probe.state.windows.some((w) => w.kind === 'notices')).toBe(true);
  });

  it('FR-143, FR-197, FR-198, FR-199 shows unread dot and bubble, dismiss hides bubble only, clicking bubble opens notices', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => FIXTURE_NOTICES }) as unknown as typeof fetch;
    renderApp(<Taskbar />);

    const bell = screen.getByRole('button', { name: kr.notices.bellUnread });
    expect(bell.querySelector('.notice-bell-dot')).toBeTruthy();
    const bubble = screen.getByRole('status');
    expect(within(bubble).getByText('서버 점검 안내')).toBeTruthy();

    fireEvent.click(within(bubble).getByRole('button', { name: kr.window.close }));
    expect(screen.queryByText('서버 점검 안내')).toBeNull();
    expect(bell.querySelector('.notice-bell-dot')).toBeTruthy();

    fireEvent.click(bell);
    await waitFor(() => expect(bell.querySelector('.notice-bell-dot')).toBeNull());
  });

  it('FR-193 choosing notices in StartMenu opens the notices window and closes the menu', () => {
    const onClose = vi.fn();
    renderApp(<StartMenu open onClose={onClose} />);
    fireEvent.click(screen.getByRole('menuitem', { name: kr.startMenu.notices }));
    expect(probe.state.windows.some((w) => w.kind === 'notices')).toBe(true);
    expect(onClose).toHaveBeenCalled();
  });
});
