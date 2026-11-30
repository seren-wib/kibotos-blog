/** Stored consent choice (SDD 5.6.11, 6.5). Missing means the visitor has not chosen. */
export type Consent = 'unset' | 'accepted' | 'rejected';

export const CONSENT_KEY = 'consent';

const DAY_MS = 86_400_000;

/**
 * Local calendar day as `YYYY-MM-DD`. `readConsent` compares these strings as UTC dates,
 * so the day count does not depend on the machine's offset.
 */
export function todayIso(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function utcDay(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return Math.floor(time / DAY_MS);
}

/**
 * Days from `date` to `today`. A rejection more than 365 days earlier is expired
 * (SDD 5.6.11, "1년 넘게"). Exactly 365 days stays `rejected`. An unparseable date does not expire.
 */
function daysBefore(date: string, today: string): number | null {
  const start = utcDay(date);
  const end = utcDay(today);
  if (start == null || end == null) return null;
  return end - start;
}

/** `consent` value's choice. Missing, broken JSON, or an unreadable store is `unset` (FR-255, FR-270). */
export function readConsent(storage: Storage, today: string): Consent {
  let raw: string | null;
  try {
    raw = storage.getItem(CONSENT_KEY);
  } catch {
    return 'unset';
  }
  if (raw == null) return 'unset';
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 'unset';
  }
  if (!parsed || typeof parsed !== 'object') return 'unset';
  const record = parsed as { choice?: unknown; date?: unknown };
  if (record.choice !== 'accepted' && record.choice !== 'rejected') return 'unset';
  if (record.choice === 'rejected' && typeof record.date === 'string') {
    const age = daysBefore(record.date, today);
    if (age != null && age > 365) return 'unset';
  }
  return record.choice;
}

/** Writes `{ choice, date }`. A store that throws does not throw onward (FR-257, FR-258). */
export function writeConsent(storage: Storage, choice: 'accepted' | 'rejected', today: string): void {
  try {
    storage.setItem(CONSENT_KEY, JSON.stringify({ choice, date: today }));
  } catch {
    // Disabled storage leaves the next read as unset (SDD 4.10.12).
  }
}

/** Removes the stored choice and does not touch cookies (FR-261). A store that throws does not throw onward. */
export function clearConsent(storage: Storage): void {
  try {
    storage.removeItem(CONSENT_KEY);
  } catch {
    // Same rule as writeConsent (SDD 5.6.11).
  }
}

export type CookieJar = {
  names(): string[];
  remove(name: string, options: { domain?: string; path: string }): void;
};

/** Deletes `_ga` and `_ga_*` on the host and on `domain`, both with `path: '/'` (FR-261, NFR-30). */
export function removeAnalyticsCookies(cookies: CookieJar, domain: string): void {
  for (const name of cookies.names()) {
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    cookies.remove(name, { path: '/' });
    cookies.remove(name, { domain, path: '/' });
  }
}

/** Reloads the current document. Withdrawal clears storage first, then reloads (SDD 4.10.12). */
export function reloadDocument(): void {
  window.location.reload();
}

/** Last two labels, or the hostname itself for a single label or an IPv4 address. */
export function registrableDomain(hostname: string): string {
  if (hostname.includes(':')) return hostname;
  const labels = hostname.split('.').filter(Boolean);
  if (labels.length >= 2 && labels.some((label) => !/^\d+$/.test(label))) return labels.slice(-2).join('.');
  return hostname;
}
