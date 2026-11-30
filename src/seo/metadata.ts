import type { Metadata } from 'next';
import type { Locale } from '../content/types';

// The address in front of canonical, hreflang and Open Graph URLs (SDD 10, `SITE_URL`).
const siteUrl = () => (process.env.SITE_URL || 'https://kibotos.dev').replace(/\/+$/, '');

// The one site picture for Open Graph on non-post screens (SDD 4.8.3, 4.10.8, FR-134).
const SITE_IMAGE = '/logo.png';
const OG_CARD_SIZE = { width: 1200, height: 630 } as const;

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
  image?: string;
}): Metadata {
  const { kind, locale, path, title, description, hasTranslation, image } = input;
  const url = absoluteUrl(path);
  const paired = PAIRED.includes(kind) || (kind === 'post' && hasTranslation);
  const en = absoluteUrl(inLocale(path, 'en'));
  const ogImage = image ? { url: absoluteUrl(image), ...OG_CARD_SIZE } : { url: absoluteUrl(SITE_IMAGE) };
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
      images: [ogImage],
    },
    ...(kind === 'post' && { twitter: { card: 'summary_large_image' } }),
    // Search results and notices stay out of the index (DR-11).
    ...((kind === 'search' || kind === 'notices') && { robots: { index: false, follow: true } }),
  };
}
