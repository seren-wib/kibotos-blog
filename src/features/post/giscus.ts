/**
 * The word giscus looks up for a post (SDD 5.4.4): the address without its leading `/`.
 * The old blog's `pathname` mapping made the same word, so existing comments still match (FR-72).
 */
export function giscusTerm(postPath: string): string {
  return postPath.replace(/^\//, '');
}
