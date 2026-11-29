import type { MDXComponents } from 'mdx/types';

/**
 * Placeholder for an embed whose client component is not in yet (SortVisualizer, SqlPlayground, FR-67).
 * Without an entry the mdx body throws at render time and the post page fails to build.
 */
const pending = (name: string) =>
  function PendingEmbed() {
    return <div className="post-embed" data-embed={name} />;
  };

/** Components the mdx bodies use (SDD 5.4.4). */
export const mdxComponents: MDXComponents = {
  SortVisualizer: pending('SortVisualizer'),
  SqlPlayground: pending('SqlPlayground'),
};
