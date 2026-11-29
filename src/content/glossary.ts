import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { slug } from 'github-slugger';
import { _contentDir } from './posts';
import { ContentCheckError, type ContentError, type GlossaryTerm } from './types';

export const LETTERS = ['0-9', ...'abcdefghijklmnopqrstuvwxyz'];

type Glossary = { terms: GlossaryTerm[]; counts: Record<string, number> };

const loaded = new Map<string, Promise<Glossary>>();

// The same slug as the old blog (github-slugger), so #<slug> addresses and term links still match (FR-80, DR-8).
export function termSlug(term: string): string {
  return slug(term);
}

// A term's letter section is the file it was written in (SDD 4.4.1): 'a.jsonl' -> 'a'.
export function _letterOf(fileName: string): string | null {
  const letter = fileName.replace(/\.jsonl$/, '');
  return fileName.endsWith('.jsonl') && LETTERS.includes(letter) ? letter : null;
}

// Rows whose slugs match become one term: the first row's term, ko and en, and every row's categories (FR-81).
export function _merge(rows: GlossaryTerm[]): GlossaryTerm[] {
  const bySlug = new Map<string, GlossaryTerm>();
  for (const row of rows) {
    const first = bySlug.get(row.slug);
    if (!first) bySlug.set(row.slug, { ...row, categories: [...row.categories] });
    else for (const c of row.categories) if (!first.categories.includes(c)) first.categories.push(c);
  }
  return [...bySlug.values()];
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');

async function load(dir: string): Promise<Glossary> {
  const errors: ContentError[] = [];
  const rows: GlossaryTerm[] = [];
  const names = (await readdir(path.join(dir, 'glossary'))).sort(
    (a, b) => LETTERS.indexOf(_letterOf(a) ?? '') - LETTERS.indexOf(_letterOf(b) ?? ''),
  );
  for (const name of names) {
    const file = `glossary/${name}`;
    const letter = _letterOf(name);
    if (!letter) {
      errors.push({ file, message: 'a glossary file is named <letter>.jsonl with letter 0-9 or a to z' });
      continue;
    }
    const lines = (await readFile(path.join(dir, file), 'utf8')).split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      const at = { file, line: i + 1 };
      let row: Record<string, unknown>;
      try {
        row = JSON.parse(line);
      } catch {
        errors.push({ ...at, message: 'not a JSON object' });
        return;
      }
      const { term, categories = [], ko = '', en = '' } = row ?? {};
      if (typeof term !== 'string' || !term.trim()) return void errors.push({ ...at, message: 'missing term' });
      if (!isStrings(categories)) return void errors.push({ ...at, message: 'categories must be a list of strings' });
      if (typeof ko !== 'string' || typeof en !== 'string') return void errors.push({ ...at, message: 'ko and en must be strings' });
      rows.push({ slug: termSlug(term), term, letter, categories, ko, en });
    });
  }
  if (errors.length) throw new ContentCheckError(errors);
  const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  const terms = _merge(rows).sort(
    (a, b) => LETTERS.indexOf(a.letter) - LETTERS.indexOf(b.letter) || byName.compare(a.term, b.term),
  );
  const counts: Record<string, number> = {};
  for (const t of terms) counts[t.letter] = (counts[t.letter] ?? 0) + 1;
  return { terms, counts };
}

export function getGlossary(): Promise<Glossary> {
  const dir = _contentDir();
  let entry = loaded.get(dir);
  if (!entry) {
    entry = load(dir);
    loaded.set(dir, entry);
  }
  return entry;
}
