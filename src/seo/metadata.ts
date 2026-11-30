import type { Metadata } from 'next';
import type { Locale } from '../content/types';

// The address in front of canonical, hreflang and Open Graph URLs (SDD 10, `SITE_URL`).
const siteUrl = () => (process.env.SITE_URL || 'https://kibotos.dev').replace(/\/+$/, '');

// The one site picture for Open Graph until the post share cards land (SDD 4.8.3, 4.10.8, STP 9.1).
const SITE_IMAGE = '/logo.png';

// The hreflang of each locale (FR-122).
export const HREFLANG = { kr: 'ko', en: 'en' } as const satisfies Record<Locale, string>;

export type PageKind = 'home' | 'parent' | 'category' | 'post' | 'tool' | 'search' | 'notices';

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path}`;
}

// The same page in the other locale: only the prefix changes.
const inLocale = (path: string, locale: Locale) => path.replace(/^\/(kr|en)(?=\/)/, `/${locale}`);

const PAIRED: PageKind[] = ['home', 'parent', 'category'];

export function pageMetadata(input: {
  kind: PageKind;
  locale: Locale;
  path: string;
  title: string;
  description: string;
  hasTranslation: boolean;
}): Metadata {
  const { kind, locale, path, title, description, hasTranslation } = input;
  const url = absoluteUrl(path);
  const paired = PAIRED.includes(kind) || (kind === 'post' && hasTranslation);
  const en = absoluteUrl(inLocale(path, 'en'));
  return {
    title,
    description,
    alternates: {
      canonical: url,
      ...(paired && { languages: { ko: absoluteUrl(inLocale(path, 'kr')), en, 'x-default': en } }),
      types: { 'application/rss+xml': absoluteUrl(locale === 'kr' ? '/feed.xml' : '/en/feed.xml') },
    },
    openGraph: {
      title,
      description,
      url,
      type: kind === 'post' ? 'article' : 'website',
      locale: HREFLANG[locale],
      images: [{ url: absoluteUrl(SITE_IMAGE) }],
    },
    ...(kind === 'post' && { twitter: { card: 'summary_large_image' } }),
    // Search results and notices stay out of the index (DR-11).
    ...((kind === 'search' || kind === 'notices') && { robots: { index: false, follow: true } }),
  };
}
