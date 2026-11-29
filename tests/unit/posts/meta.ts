import type { PostMeta } from '../../../src/content/types';

/** A list post with defaults, for the list window tests. */
export function meta(over: Partial<PostMeta> & { slug: string }): PostMeta {
  const parent = over.parent ?? 'dev';
  const category = over.category ?? 'git';
  return {
    path: `/kr/blog/${parent}/${category}/${over.slug}/`,
    parent,
    category,
    title: over.slug,
    date: '2026-11-01',
    lastmod: null,
    level: null,
    study: false,
    aiGenerated: false,
    hasTranslation: false,
    order: 0,
    ...over,
  };
}
