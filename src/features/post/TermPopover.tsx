'use client';
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { GlossaryTerm, Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { useWindowsContext } from '../../windows/useWindows';

type Entry = Pick<GlossaryTerm, 'slug' | 'term' | 'categories' | 'ko' | 'en'>;

// Letter files fetched once per page (SDD 4.3.9). The glossary window keeps its own store;
// the two can share one when glossaryStore.loadLetter lands (SDD 5.4.5).
const letters = new Map<string, Promise<Entry[]>>();

/** Test hook: forget the fetched letter files. */
export function _resetTerms() {
  letters.clear();
}

function letterFile(letter: string): Promise<Entry[]> {
  let got = letters.get(letter);
  if (!got) {
    got = fetch(`/data/glossary/${letter}.json`).then((r) => {
      if (!r.ok) throw new Error(`glossary ${letter}: ${r.status}`);
      return r.json() as Promise<Entry[]>;
    });
    got.catch(() => letters.delete(letter));
    letters.set(letter, got);
  }
  return got;
}

type Open = { entry: Entry; top: number; left: number };

/**
 * The post body with the term link popup (SDD 4.3.6). One click handler on the body catches every
 * `a.gl` (FR-68, FR-69). Without the letter file the link goes to its own glossary address.
 */
export function TermPopover({ locale, children }: { locale: Locale; children: ReactNode }) {
  const { open: openWindow } = useWindowsContext();
  const t = getDictionary(locale).post;
  const body = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Open | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!shown) return;
    const outside = (e: Event) => {
      if (!popup.current?.contains(e.target as Node)) setShown(null);
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setShown(null);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [shown]);

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as Element).closest?.('a.gl');
    if (!(link instanceof HTMLAnchorElement) || !body.current?.contains(link)) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const { term: slug, letter } = link.dataset;
    if (!slug || !letter) return;
    e.preventDefault();
    const href = link.getAttribute('href') ?? '';
    const box = body.current.getBoundingClientRect();
    const at = link.getBoundingClientRect();
    letterFile(letter)
      .then((entries) => {
        const entry = entries.find((x) => x.slug === slug);
        if (!entry) throw new Error(`glossary ${slug}: not in ${letter}`);
        setShown({ entry, top: at.bottom - box.top, left: at.left - box.left });
      })
      .catch(() => window.location.assign(href));
  };

  return (
    <div className="post-body" ref={body} onClick={onClick}>
      {children}
      {shown && (
        <div
          ref={popup}
          className="term-popup"
          role="dialog"
          aria-labelledby={titleId}
          style={{ top: shown.top, left: shown.left }}
        >
          <strong id={titleId} className="term-popup-name">
            {shown.entry.term}
          </strong>
          <p className="term-popup-text">{locale === 'kr' ? shown.entry.ko : shown.entry.en}</p>
          {shown.entry.categories.length > 0 && <p className="term-popup-categories">{shown.entry.categories.join(', ')}</p>}
          <button
            type="button"
            className="term-popup-open"
            onClick={() => {
              openWindow('glossary', { term: shown.entry.slug });
              setShown(null);
            }}
          >
            {t.openGlossary}
          </button>
        </div>
      )}
    </div>
  );
}
