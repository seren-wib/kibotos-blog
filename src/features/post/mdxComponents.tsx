import type { MDXComponents } from 'mdx/types';
import type { ComponentProps } from 'react';
import type { Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { CopyButton } from './CopyButton';

/**
 * Placeholder for an embed whose client component is not in yet (SortVisualizer, SqlPlayground, FR-67).
 * Both run code through the playground runner (SDD 4.6.4) and come with the playground window.
 * Without an entry the mdx body throws at render time and the post page fails to build.
 */
const pending = (name: string) =>
  function PendingEmbed() {
    return <div className="post-embed" data-embed={name} />;
  };

/** Images keep their `/static/images/...` address and load when scrolled near (FR-66). */
function Img(props: ComponentProps<'img'>) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img loading="lazy" decoding="async" {...props} />;
}

/**
 * Components the mdx bodies use (SDD 5.4.4). Tables are wrapped in their scroll box at build time
 * by the content pipeline (`_rehypeWrapTables`, FR-65), so `table` needs no entry here.
 */
export function mdxComponents(locale: Locale): MDXComponents {
  const labels = getDictionary(locale).post;
  return {
    img: Img,
    // A code block with its copy button (FR-62, FR-63). The file name tab sits just before it (FR-157).
    pre: (props: ComponentProps<'pre'>) => (
      <div className="code-block">
        <pre {...props} />
        <CopyButton labels={{ copy: labels.copy, copied: labels.copied }} />
      </div>
    ),
    SortVisualizer: pending('SortVisualizer'),
    SqlPlayground: pending('SqlPlayground'),
  };
}
