'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GlossaryTerm } from '../../content/types';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { _knownLetter, findTerms, LETTERS, letterOf, loadLetter, loadNames, type TermName } from './glossaryStore';
import { TermEntry } from './TermEntry';
import { useWindowAddress } from './useWindowAddress';
import './glossary.css';

type Section = { status: 'loading' } | { status: 'error' } | { status: 'ready'; terms: GlossaryTerm[] };

const HIGHLIGHT_MS = 2000;
const labelOf = (letter: string) => (letter === '0-9' ? letter : letter.toUpperCase());

/** The slug after `#` in a window address, or null. */
function slugOf(address: string | null): string | null {
  const hash = address?.split('#')[1];
  if (!hash) return null;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

/**
 * Glossary window (SDD 4.4, 7.7): the find box over one section per letter. Opening it fetches
 * nothing; the counts come with the shell data (FR-74, FR-75). A section fetches its letter file
 * when it first expands (FR-76, FR-77). `#<slug>` in the address expands that term's section,
 * scrolls to it and highlights it for a moment (FR-80, FR-88).
 */
export function GlossaryWindow() {
  const { locale, glossaryCounts } = useShellData();
  const t = useDictionary().glossary;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [sections, setSections] = useState<Record<string, Section>>({});
  const [query, setQuery] = useState('');
  const [names, setNames] = useState<TermName[] | null>(null);
  const [namesFailed, setNamesFailed] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const alive = useRef(true);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Letters whose file is loading or loaded; a failed one leaves so expanding again retries.
  const requested = useRef(new Set<string>());
  const fetchSection = useCallback((letter: string) => {
    requested.current.add(letter);
    setSections((s) => ({ ...s, [letter]: { status: 'loading' } }));
    loadLetter(letter).then(
      (terms) => alive.current && setSections((s) => ({ ...s, [letter]: { status: 'ready', terms } })),
      () => {
        requested.current.delete(letter);
        if (alive.current) setSections((s) => ({ ...s, [letter]: { status: 'error' } }));
      },
    );
  }, []);

  const expand = useCallback(
    (letter: string) => {
      setExpanded((e) => new Set(e).add(letter));
      if (!requested.current.has(letter)) fetchSection(letter);
    },
    [fetchSection],
  );

  const toggle = (letter: string) => {
    if (!expanded.has(letter)) return expand(letter);
    setExpanded((e) => {
      const next = new Set(e);
      next.delete(letter);
      return next;
    });
  };

  const fetchNames = useCallback(() => {
    setNamesFailed(false);
    const pending = loadNames();
    pending.then(
      (list) => alive.current && setNames(list),
      () => alive.current && setNamesFailed(true),
    );
    return pending;
  }, []);

  // Open at a term: the letter from a loaded letter file, else from names.json (SDD 4.4.4).
  const goTo = useCallback(
    async (slug: string) => {
      let letter = _knownLetter(slug);
      if (!letter) {
        try {
          letter = letterOf(await fetchNames(), slug);
        } catch {
          return;
        }
      }
      if (!letter || !alive.current) return;
      setQuery('');
      expand(letter);
      setTarget(slug);
    },
    [expand, fetchNames],
  );

  const address = useWindowAddress('glossary');
  const wanted = slugOf(address);
  useEffect(() => {
    // The address is an outside system here: a new #<slug> expands and scrolls (SDD 4.4.4).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted) void goTo(wanted);
  }, [wanted, goTo]);

  // Once the term is drawn: scroll to it and highlight it for a moment.
  useEffect(() => {
    if (!target) return;
    const el = root.current?.querySelector<HTMLElement>(`[id="${CSS.escape(target)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    setHighlight(target);
    setTarget(null);
  }, [target, sections, expanded]);
  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlight]);

  const onFind = (value: string) => {
    setQuery(value);
    if (value.trim() && !names) void fetchNames().catch(() => {});
  };

  const finding = query.trim() !== '';
  const found = names ? findTerms(names, query) : [];

  return (
    <div className="glossary-window" ref={root}>
      <div className="glossary-find">
        <input
          type="search"
          value={query}
          aria-label={t.find}
          placeholder={t.find}
          onChange={(e) => onFind(e.target.value)}
        />
      </div>
      {finding ? (
        <div className="glossary-results" aria-label={t.results}>
          {namesFailed ? (
            <p className="glossary-note">
              {t.failed}{' '}
              <button type="button" className="list-button" onClick={() => void fetchNames().catch(() => {})}>
                {t.retry}
              </button>
            </p>
          ) : !names ? (
            <p className="glossary-note" role="status">
              {t.loading}
            </p>
          ) : found.length === 0 ? (
            <p className="glossary-note">{t.noMatch}</p>
          ) : (
            <ul>
              {found.map(([slug, term]) => (
                <li key={slug}>
                  <button type="button" className="glossary-result" onClick={() => void goTo(slug)}>
                    {term}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="glossary-sections" aria-label={t.sections}>
          {LETTERS.map((letter) => {
            const open = expanded.has(letter);
            const section = sections[letter];
            return (
              <section key={letter} className="glossary-section" data-letter={letter}>
                <h3>
                  <button type="button" aria-expanded={open} onClick={() => toggle(letter)}>
                    {`${labelOf(letter)} (${glossaryCounts[letter] ?? 0})`}
                  </button>
                </h3>
                {open &&
                  (!section || section.status === 'loading' ? (
                    <p className="glossary-note" role="status">
                      {t.loading}
                    </p>
                  ) : section.status === 'error' ? (
                    <p className="glossary-note">
                      {t.failed}{' '}
                      <button type="button" className="list-button" onClick={() => fetchSection(letter)}>
                        {t.retry}
                      </button>
                    </p>
                  ) : (
                    <ul>
                      {section.terms.map((term) => (
                        <TermEntry key={term.slug} term={term} locale={locale} highlight={highlight === term.slug} />
                      ))}
                    </ul>
                  ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
