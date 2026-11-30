import type { Locale } from '../../content/types';
import type { NoticeRef } from '../../shell/types';

const MAX_AGE_DAYS = 30;
const MS_PER_DAY = 86_400_000;

export const NOTICES_READ_EVENT = 'kibotos:notices-read';

const key = (locale: Locale) => `notices-read:${locale}`;

function dayMs(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Unread notices published within 30 days of `today`, newest first (SDD 4.10.4, 5.6.3, FR-143, FR-197, FR-201). */
export function unreadNotices(refs: NoticeRef[], read: string[], today: string): NoticeRef[] {
  const todayMs = dayMs(today);
  if (!Number.isFinite(todayMs)) return [];
  const seen = new Set(read);
  return refs
    .filter((ref) => {
      if (seen.has(ref.id)) return false;
      const d = dayMs(ref.date);
      if (!Number.isFinite(d)) return false;
      return (todayMs - d) / MS_PER_DAY <= MAX_AGE_DAYS;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

/** Returns `window.localStorage` or `null` if blocked by browser privacy settings. */
export function safeLocalStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Reads the per-locale read notice id list from storage. Never throws (SDD 5.6.3, FR-200). */
export function readIds(storage: Storage | null, locale: Locale): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key(locale));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Marks every notice currently in `refs` as read for `locale`, pruning stale ids (SDD 4.10.4, 5.6.3, FR-200). */
export function markAllRead(storage: Storage | null, locale: Locale, refs: NoticeRef[]): void {
  if (storage) {
    try {
      storage.setItem(key(locale), JSON.stringify(refs.map((r) => r.id)));
    } catch {
      // Storage disabled or full: ignore per SDD 4.10.4.
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTICES_READ_EVENT, { detail: locale }));
  }
}
