'use client';
import type { MouseEvent, ReactNode } from 'react';
import type { PostMeta } from '../../content/types';
import { formatDate, useNow } from '../../shell/clock';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { WindowLink } from '../../windows/WindowLink';
import { FetchError } from '../states/FetchError';
import { AiChip } from './AiChip';
import { isNew } from './new';
import { NewBadge } from './NewBadge';
import './posts.css';

/** Level chip text; study posts and posts with no level show a dash (DR-7). */
const levelText = (level: PostMeta['level']) => (level === null ? '—' : `Lv${level}`);

// A click anywhere on the row follows the title link, so the whole row opens the post (FR-41, FR-47).
const followRow = (e: MouseEvent<HTMLTableRowElement>) => {
  if ((e.target as HTMLElement).closest('a, button')) return;
  e.currentTarget.querySelector('a')?.click();
};

/**
 * The table the latest and post list windows share (SDD 4.3.2, 5.4.2): sticky head row, the
 * category and date columns hidden at phone width, level chips and the AI chip (FR-36, FR-39,
 * FR-40, FR-173, DR-7). `status` draws the loading or failed row under the posts (FR-153).
 */
export function PostTable({
  posts,
  empty,
  status = null,
  onRetry,
  tail,
}: {
  posts: PostMeta[];
  empty: string;
  status?: 'loading' | 'error' | null;
  onRetry?: () => void;
  /** Drawn after the table, e.g. the latest window's scroll sentinel. */
  tail?: ReactNode;
}) {
  const { locale } = useShellData();
  const t = useDictionary().postTable;
  const now = useNow();
  const today = now ? formatDate(now) : null;

  return (
    <div className="post-table-box">
      <table className="post-table">
        <thead>
          <tr>
            <th scope="col">{t.title}</th>
            <th scope="col" className="post-table-wide">
              {t.category}
            </th>
            <th scope="col">{t.level}</th>
            <th scope="col" className="post-table-wide">
              {t.date}
            </th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.path} data-path={p.path} onClick={followRow}>
              <td data-col="title">
                <WindowLink href={p.path} windowTitle={p.title} className="post-table-link">
                  {p.title}
                </WindowLink>
                {today && isNew(p.date, today) && <NewBadge />}
                {p.aiGenerated && <AiChip locale={locale} />}
              </td>
              <td data-col="category" className="post-table-wide">
                {`${p.parent}/${p.category}`}
              </td>
              <td data-col="level">
                <span className="level-chip" data-level={p.level ?? 'none'}>
                  {levelText(p.level)}
                </span>
              </td>
              <td data-col="date" className="post-table-wide">
                <time dateTime={p.date}>{p.date}</time>
              </td>
            </tr>
          ))}
          {posts.length === 0 && status === null && (
            <tr className="post-table-note">
              <td colSpan={4}>{empty}</td>
            </tr>
          )}
          {status === 'loading' && (
            <tr className="post-table-note" aria-live="polite">
              <td colSpan={4}>{t.loading}</td>
            </tr>
          )}
          {status === 'error' && (
            <tr className="post-table-note" role="alert">
              <td colSpan={4}>
                <FetchError inline message={t.failed} retry={t.retry} onRetry={onRetry} />
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {tail}
    </div>
  );
}
