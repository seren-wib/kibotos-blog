import type { GlossaryTerm } from '../../content/types';

/** One row of `/data/glossary/names.json`: slug, term and the term's letter section (SDD 4.4.1). */
export type TermName = [slug: string, term: string, letter: string];

/** Letter sections in screen order (SDD 4.4.1). The same list as the content pipeline's. */
export const LETTERS: readonly string[] = ['0-9', ...'abcdefghijklmnopqrstuvwxyz'];

// One module-level store for the glossary window, the term popover and search, so no file is
// fetched twice while the page lives (SDD 4.4.1). A failed request is forgotten so the next call tries again.
const letters = new Map<string, Promise<GlossaryTerm[]>>();
const loadedLetters = new Map<string, GlossaryTerm[]>();
let names: Promise<TermName[]> | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return (await response.json()) as T;
}

/** The terms of one letter section from `/data/glossary/<letter>.json` (SDD 5.4.5, FR-76). */
export function loadLetter(letter: string): Promise<GlossaryTerm[]> {
  let pending = letters.get(letter);
  if (!pending) {
    pending = fetchJson<Omit<GlossaryTerm, 'letter'>[]>(`/data/glossary/${letter}.json`).then((rows) => {
      const terms = rows.map((row) => ({ ...row, letter }));
      loadedLetters.set(letter, terms);
      return terms;
    });
    pending.catch(() => letters.delete(letter));
    letters.set(letter, pending);
  }
  return pending;
}

/** Every term's slug, name and letter from `/data/glossary/names.json` (SDD 5.4.5, FR-79, FR-86). */
export function loadNames(): Promise<TermName[]> {
  if (!names) {
    const pending = fetchJson<TermName[]>('/data/glossary/names.json');
    pending.catch(() => {
      if (names === pending) names = null;
    });
    names = pending;
  }
  return names;
}

/** Terms whose name holds `query`, case-insensitive, in `names` order (FR-79, FR-86). */
export function findTerms(list: TermName[], query: string): TermName[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return list.filter(([, term]) => term.toLowerCase().includes(q));
}

/** The letter section of a slug as `names.json` says. Never computed from the slug (SDD 4.4.1, FR-80, FR-88). */
export function letterOf(list: TermName[], slug: string): string | null {
  return list.find(([s]) => s === slug)?.[2] ?? null;
}

/**
 * The letter of a slug from a letter file already loaded, or null. A term popover has loaded the
 * term's letter file before it opens the glossary window, so that path needs no `names.json` (SDD 4.4.4).
 */
export function _knownLetter(slug: string): string | null {
  for (const [letter, terms] of loadedLetters) if (terms.some((t) => t.slug === slug)) return letter;
  return null;
}

/** Test hook: forgets every file in memory. */
export function _resetGlossary(): void {
  letters.clear();
  loadedLetters.clear();
  names = null;
}
