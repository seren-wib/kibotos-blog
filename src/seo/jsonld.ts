import type { Post } from '../content/types';
import { absoluteUrl, HREFLANG } from './metadata';

// The schema.org BlogPosting of a post page (FR-167). The modified date is `lastmod`, else `date`.
export function blogPostingJsonLd(post: Post): Record<string, unknown> {
  const url = absoluteUrl(post.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    dateModified: post.lastmod ?? post.date,
    url,
    mainEntityOfPage: url,
    inLanguage: HREFLANG[post.locale],
  };
}
