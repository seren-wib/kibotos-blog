import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { ContentCheckError, type ContentError, type Locale } from './types';

// [Term](glossary:<slug>) -> /<locale>/glossary/#<slug> with the term marks (SDD 4.7.5, FR-138).
// `known` maps each glossary slug to its letter section, for data-letter. Unknown slugs fail the build,
// all of a file's unknown slugs at once (FR-139).
export function remarkGlossaryLinks(options: { locale: Locale; known: Map<string, string>; file: string }) {
  const { locale, known, file } = options;
  return (tree: Root) => {
    const errors: ContentError[] = [];
    visit(tree, 'link', (node) => {
      if (!node.url.startsWith('glossary:')) return;
      const slug = node.url.slice('glossary:'.length);
      const letter = known.get(slug);
      if (letter === undefined) {
        errors.push({ file, line: node.position?.start.line, message: `unknown glossary slug "${slug}"` });
        return;
      }
      node.url = `/${locale}/glossary/#${slug}`;
      node.data = { ...node.data, hProperties: { className: ['gl'], dataTerm: slug, dataLetter: letter } };
    });
    if (errors.length) throw new ContentCheckError(errors);
  };
}
