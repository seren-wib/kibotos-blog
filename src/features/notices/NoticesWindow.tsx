'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Notice } from '../../content/types';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { FetchError } from '../states/FetchError';
import { loadNotices } from './noticesStore';
import { formatRange } from './time';
import { markAllRead, safeLocalStorage } from './unread';
import './notices.css';

type State =
  | { status: 'loading' }
  | { status: 'ready'; items: Notice[]; timeZone: string }
  | { status: 'error' };

/** Notices list window with type chips, accordion bodies and device-timezone maintenance range (SDD 4.10.3, FR-142, FR-195, FR-196, FR-200, FR-202). */
export function NoticesWindow() {
  const { locale, notices: refs } = useShellData();
  const dict = useDictionary();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Mark all current shell notices read the moment the window opens, even if the fetch fails (SDD 4.10.4, FR-200).
    markAllRead(safeLocalStorage(), locale, refs);
    let cancelled = false;
    loadNotices(locale)
      .then((items) => {
        if (!cancelled) {
          setState({ status: 'ready', items, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [locale, refs, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.status === 'error') {
    return <FetchError message={dict.states.failed} retry={dict.states.retry} onRetry={retry} />;
  }

  if (state.status === 'loading') {
    if (refs.length === 0) return <p className="notices-empty">{dict.notices.empty}</p>;
    return (
      <ul className="notices-list">
        {refs.map((ref) => (
          <li key={ref.id} className="notice-item">
            <div className="notice-row">
              <span className="notice-title">{ref.title}</span>
              <time className="notice-date">{ref.date}</time>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (state.items.length === 0) {
    return <p className="notices-empty">{dict.notices.empty}</p>;
  }

  return (
    <ul className="notices-list">
      {state.items.map((notice) => {
        const open = expandedId === notice.id;
        return (
          <li key={notice.id} className="notice-item">
            <button
              type="button"
              className="notice-row"
              aria-expanded={open}
              onClick={() => setExpandedId((cur) => (cur === notice.id ? null : notice.id))}
            >
              <span className={`notice-chip notice-chip-${notice.type}`}>{dict.notices.types[notice.type]}</span>
              <span className="notice-title">{notice.title}</span>
              <time className="notice-date">{notice.date}</time>
            </button>
            {notice.start && notice.end && (
              <p className="notice-range">{formatRange(notice.start, notice.end, state.timeZone)}</p>
            )}
            {open && <div className="notice-body" dangerouslySetInnerHTML={{ __html: notice.html }} />}
          </li>
        );
      })}
    </ul>
  );
}
