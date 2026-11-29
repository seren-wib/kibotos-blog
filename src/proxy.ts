import { NextResponse, type NextRequest } from 'next/server';

// Runs after the legacy rules of `redirects()` (SDD 4.8.1, rows 5 and 6).

const LOCALE_PREFIX = /^\/(kr|en)(\/|$)/;

// Next.js preview and draft mode cookies. The blog uses neither, but the image holds the keys Next.js
// makes at build time, so a forged cookie must never reach a page and make it render per request (NFR-42).
const DROPPED_COOKIES = ['__prerender_bypass', '__next_preview_data'];

// Adds /kr when there is no locale prefix and the trailing slash when it is missing, in one step (FR-164).
// The same value back when there is nothing to fix.
export function normalizePath(pathname: string): string {
  let path = LOCALE_PREFIX.test(pathname) ? pathname : `/kr${pathname}`;
  if (!path.endsWith('/')) path += '/';
  return path;
}

// kr when any listed language is Korean, else en (FR-129). Same rule as `preferredLocale` (SDD 5.3.3).
function localeOf(acceptLanguage: string | null): 'kr' | 'en' {
  const korean = (acceptLanguage ?? '')
    .split(',')
    .map((part) => part.split(';')[0].trim().toLowerCase())
    .some((lang) => lang === 'ko' || lang.startsWith('ko-'));
  return korean ? 'kr' : 'en';
}

function withoutPreviewCookies(cookie: string): string | null {
  const parts = cookie.split(';').map((part) => part.trim());
  const kept = parts.filter((part) => part && !DROPPED_COOKIES.includes(part.split('=')[0]));
  return kept.length === parts.filter(Boolean).length ? null : kept.join('; ');
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  // A plain URL, not NextURL: NextURL drops the trailing slash when the request had none (SDD 3.1).
  const url = new URL(request.url);

  if (pathname === '/') {
    url.pathname = `/${localeOf(request.headers.get('accept-language'))}/`;
    const res = NextResponse.redirect(url, 307);
    // The answer depends on the visitor, so no cache keeps it (SDD 4.8.7).
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  const fixed = normalizePath(pathname);
  if (fixed !== pathname) {
    url.pathname = fixed;
    return NextResponse.redirect(url, 308);
  }

  const cookie = request.headers.get('cookie');
  const kept = cookie === null ? null : withoutPreviewCookies(cookie);
  if (kept === null) return NextResponse.next();
  const headers = new Headers(request.headers);
  if (kept) headers.set('cookie', kept);
  else headers.delete('cookie');
  return NextResponse.next({ request: { headers } });
}

// Everything except /_next/ and addresses that end in a file name with an extension (SDD 4.8.1, row 6).
export const config = {
  matcher: ['/((?!_next/|.*\\.[^/]*$).*)'],
};
