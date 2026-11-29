import type { PostMeta } from '../../content/types';
import type { PostFilter } from './types';

const newest = (a: PostMeta, b: PostMeta) => b.date.localeCompare(a.date) || a.order - b.order;
const oldest = (a: PostMeta, b: PostMeta) => a.date.localeCompare(b.date) || a.order - b.order;
const chapter = (a: PostMeta, b: PostMeta) => a.order - b.order;

/**
 * The posts the filter keeps, sorted (SDD 4.3.3, 5.4.2). Chapter order needs a category; without
 * one it sorts newest first (FR-46). Does not change `posts`.
 */
export function filterPosts(posts: PostMeta[], filter: PostFilter): PostMeta[] {
  const { parent, category, level, sort } = filter;
  const kept = posts.filter(
    (p) =>
      (!parent || p.parent === parent) &&
      (!category || p.category === category) &&
      (level === 'all' || (level === 'study' ? p.study : p.level === level)),
  );
  const order = sort === 'oldest' ? oldest : sort === 'chapter' && category ? chapter : newest;
  return kept.sort(order);
}
