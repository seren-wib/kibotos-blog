'use client';
import { useEffect, useState } from 'react';
import { NOTICES_READ_EVENT, readIds, safeLocalStorage, unreadNotices } from '../features/notices/unread';
import { useWindows } from '../windows/useWindows';
import { formatDate, useNow } from './clock';
import { NoticeBubble } from './NoticeBubble';
import { useDictionary, useShellData } from './ShellProvider';

/**
 * Tray bell button with unread dot and notification bubble (SDD 4.10.4, FR-143, FR-194, FR-197 ~ FR-201).
 * Server HTML draws no dot and no bubble because read state and today's date exist only in the browser.
 */
export function NoticeBell() {
  const { locale, notices } = useShellData();
  const dict = useDictionary();
  const { open, state } = useWindows();
  const now = useNow();
  const [dismissed, setDismissed] = useState(false);
  const [revision, setRevision] = useState(0);

  const noticesWindowOpen = state.windows.some((w) => w.kind === 'notices');

  useEffect(() => {
    const refresh = () => setRevision((v) => v + 1);
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === `notices-read:${locale}`) refresh();
    };
    window.addEventListener(NOTICES_READ_EVENT, refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(NOTICES_READ_EVENT, refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, [locale]);

  // `revision` forces recomputation when NoticesWindow writes localStorage in this tab.
  const unread =
    now && !noticesWindowOpen
      ? (void revision, unreadNotices(notices, readIds(safeLocalStorage(), locale), formatDate(now)))
      : [];
  const hasUnread = unread.length > 0;

  return (
    <div className="notice-bell-wrap">
      {hasUnread && !dismissed && (
        <NoticeBubble notice={unread[0]} onOpen={() => open('notices')} onDismiss={() => setDismissed(true)} />
      )}
      <button
        type="button"
        className="notice-bell"
        aria-label={hasUnread ? dict.notices.bellUnread : dict.notices.bell}
        title={hasUnread ? dict.notices.bellUnread : dict.notices.bell}
        onClick={() => open('notices')}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="notice-bell-icon">
          <path
            d="M6 1h2v1h2v2h1v4h1v2H2V8h1V4h1V2h2V1zm0 10h2v2H6v-2z"
            fill="currentColor"
          />
        </svg>
        {hasUnread && <span className="notice-bell-dot" aria-hidden="true" />}
      </button>
    </div>
  );
}
