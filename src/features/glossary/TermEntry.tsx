import type { GlossaryTerm, Locale } from '../../content/types';

/**
 * One glossary term (SDD 7.7.3, FR-78): the name in bold, the description in the screen language
 * and category chips. The element id is the slug, so `#<slug>` finds it.
 */
export function TermEntry({ term, locale, highlight }: { term: GlossaryTerm; locale: Locale; highlight: boolean }) {
  return (
    <li id={term.slug} className="term-entry" data-highlight={highlight ? '' : undefined}>
      <strong className="term-entry-name">{term.term}</strong>
      <span className="term-entry-text">{locale === 'kr' ? term.ko : term.en}</span>
      {term.categories.length > 0 && (
        <span className="term-entry-chips">
          {term.categories.map((c) => (
            <span key={c} className="term-chip" data-category={c}>
              {c}
            </span>
          ))}
        </span>
      )}
    </li>
  );
}
