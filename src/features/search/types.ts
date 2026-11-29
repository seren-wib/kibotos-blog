/** `/data/<locale>/search.json` (SDD 4.5.1, 5.4.1). `scripts/generate-search-index.ts` writes the same shape. */
export type SearchIndex = {
  /** Published posts; `text` is the body without markup. */
  posts: { path: string; title: string; summary: string; text: string }[];
  /** Words of titles and bodies: lower case, two letters or more, no repeats. For spelling suggestions. */
  vocab: string[];
};

/** One post result (SDD 5.4.1, FR-85). `count` is the number of matches in the body. */
export type PostHit = {
  path: string;
  title: string;
  count: number;
  excerpt: { before: string; match: string; after: string };
};
