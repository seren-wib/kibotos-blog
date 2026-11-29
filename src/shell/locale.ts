import type { Locale } from '../content/types';

// /<locale>/blog/<parent>/<category>/<slug>/ is a post address (SDD 8).
const POST = /^\/(kr|en)\/blog\/[^/]+\/[^/]+\/[^/]+\/?$/;

/** The same screen in the other language (SDD 5.3.3, FR-103, FR-104). */
export function otherLocalePath(pathname: string, target: Locale, hasTranslation: boolean): string {
  if (POST.test(pathname) && !hasTranslation && !pathname.startsWith(`/${target}/`)) return `/${target}/`;
  return pathname.replace(/^\/(kr|en)(?=\/|$)/, `/${target}`);
}

/** `kr` when Accept-Language takes Korean, else `en` (FR-129). */
export function preferredLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return 'en';
  for (const part of acceptLanguage.split(',')) {
    const [tag, ...params] = part.trim().toLowerCase().split(';');
    if (tag !== 'ko' && !tag.startsWith('ko-')) continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    if (q === undefined || Number(q.slice(2)) > 0) return 'kr';
  }
  return 'en';
}
