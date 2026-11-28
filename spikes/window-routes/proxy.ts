import { NextResponse, type NextRequest } from 'next/server';

// Origin-side redirects. `/` picks a locale from Accept-Language (307);
// any other path gets its locale prefix and trailing slash in a single 308.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const url = request.nextUrl.clone();
  if (pathname === '/') {
    const langs = (request.headers.get('accept-language') ?? '')
      .split(',')
      .map((p) => p.split(';')[0].trim().toLowerCase());
    url.pathname = langs.some((l) => l === 'ko' || l.startsWith('ko-')) ? '/kr/' : '/en/';
    return NextResponse.redirect(url, 307);
  }
  // Locale prefix and trailing slash are fixed in one hop (skipTrailingSlashRedirect is on).
  const first = pathname.split('/')[1];
  let target = first === 'kr' || first === 'en' ? pathname : `/kr${pathname}`;
  if (!target.endsWith('/')) target += '/';
  if (target === pathname) return NextResponse.next();
  // A plain URL, not nextUrl: NextURL drops the trailing slash when the request had none.
  const location = new URL(target + request.nextUrl.search, request.url);
  return NextResponse.redirect(location, 308);
}

export const config = { matcher: ['/((?!_next|.*\\..*).*)'] };
