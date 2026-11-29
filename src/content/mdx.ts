import 'server-only';
import { evaluate } from '@mdx-js/mdx';
import type { Element, ElementContent, Root as HastRoot } from 'hast';
import type { Code, Paragraph, Root as MdastRoot } from 'mdast';
import type { ComponentType } from 'react';
import * as runtime from 'react/jsx-runtime';
import rehypeKatex from 'rehype-katex';
import rehypePrismPlus from 'rehype-prism-plus';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { remarkAlert } from 'remark-github-blockquote-alert';
import remarkMath from 'remark-math';
import type { PluggableList } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { getGlossary } from './glossary';
import { remarkGlossaryLinks } from './remark-glossary-links';
import { ContentCheckError, type Heading, type Post } from './types';

// ```js:app.js -> a file name element above the block, and lang 'js' (FR-157).
export function _remarkCodeTitle() {
  return (tree: MdastRoot) => {
    visit(tree, 'code', (node: Code, index, parent) => {
      const at = node.lang?.indexOf(':') ?? -1;
      if (!node.lang || at < 0 || !parent || index === undefined) return;
      const title = node.lang.slice(at + 1);
      node.lang = node.lang.slice(0, at) || null;
      const label: Paragraph = {
        type: 'paragraph',
        data: { hName: 'div', hProperties: { className: ['remark-code-title'] } },
        children: [{ type: 'text', value: title }],
      };
      parent.children.splice(index, 0, label);
      return [SKIP, index + 2];
    });
  };
}

// Every table inside a horizontal scroll box (FR-65).
export function _rehypeWrapTables() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'table' || !parent || index === undefined) return;
      const box: Element = { type: 'element', tagName: 'div', properties: { className: ['table-scroll'] }, children: [node] };
      parent.children[index] = box;
      return [SKIP, index + 1];
    });
  };
}

const hastText = (node: ElementContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(hastText).join('') : '';

// Heading ids from rehype-slug and their text, in document order (FR-59).
export function _collectHeadings(into: Heading[]) {
  return () => (tree: HastRoot) => {
    visit(tree, 'element', (node: Element) => {
      const depth = /^h([1-6])$/.exec(node.tagName)?.[1];
      if (depth && typeof node.properties.id === 'string') {
        into.push({ id: node.properties.id, text: hastText(node).trim(), depth: Number(depth) });
      }
    });
  };
}

// The words of a post for the search index: text, inline code, code blocks and math, without markup (SDD 4.5.1).
function remarkCollectText(into: string[]) {
  return () => (tree: MdastRoot) => {
    visit(tree, (node) => {
      if (['text', 'inlineCode', 'code', 'math', 'inlineMath'].includes(node.type) && 'value' in node) {
        into.push(String(node.value));
      }
    });
  };
}

export function _plugins(post: Post, known: Map<string, string>, headings: Heading[], words: string[]) {
  const remarkPlugins: PluggableList = [
    remarkGfm,
    remarkMath,
    remarkAlert,
    _remarkCodeTitle,
    [remarkGlossaryLinks, { locale: post.locale, known, file: post.filePath }],
    remarkCollectText(words),
  ];
  const rehypePlugins: PluggableList = [
    rehypeSlug,
    rehypeKatex,
    [rehypePrismPlus, { ignoreMissing: true }],
    _rehypeWrapTables,
    _collectHeadings(headings),
  ];
  return { remarkPlugins, rehypePlugins };
}

export async function compilePost(post: Post): Promise<{ Body: ComponentType; headings: Heading[]; text: string }> {
  const { terms } = await getGlossary();
  const known = new Map(terms.map((t) => [t.slug, t.letter]));
  const headings: Heading[] = [];
  const words: string[] = [];
  try {
    const { default: Body } = await evaluate(
      { value: post.body, path: post.filePath },
      { ...runtime, ..._plugins(post, known, headings, words) },
    );
    return { Body: Body as ComponentType, headings, text: words.join(' ').replace(/\s+/g, ' ').trim() };
  } catch (error) {
    if (error instanceof ContentCheckError) throw error;
    const { line, reason, message } = error as { line?: number; reason?: string; message: string };
    throw new ContentCheckError([{ file: post.filePath, line, message: `mdx: ${reason ?? message}` }]);
  }
}
