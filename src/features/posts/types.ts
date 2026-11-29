/** What the post list window filters and sorts by (SDD 5.4.1, FR-44 ~ FR-46). */
export type PostFilter = {
  parent?: string;
  category?: string;
  level: 'all' | 1 | 2 | 3 | 'study';
  sort: 'newest' | 'oldest' | 'chapter';
};
