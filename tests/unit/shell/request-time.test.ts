import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// SDD 4.2.1, 4.1.6. Code that Next.js runs on a request (the shell layout and the 404 inside the shell)
// must not reach the content readers: the image has no content folder (FR-272). The modules below are
// followed through every local import, and none may be a content reader.
const REQUEST_TIME = ['src/app/[locale]/layout.tsx', 'src/app/[locale]/not-found.tsx', 'src/app/[locale]/[...rest]/page.tsx'];

// Readers of CONTENT_DIR. src/content/types.ts holds types and constants only and stays allowed.
const CONTENT_READERS = [
  'src/content/posts.ts',
  'src/content/tree.ts',
  'src/content/glossary.ts',
  'src/content/mdx.ts',
  'src/shell/data.ts',
];

const IMPORT = /^\s*(?:import|export)\s[^;]*?\sfrom\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm;

function localImports(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  const specs = [...source.matchAll(IMPORT)].map((m) => m[1] ?? m[2] ?? m[3]);
  return specs
    .filter((spec) => spec.startsWith('.') || spec.startsWith('@/'))
    .filter((spec) => !spec.endsWith('.css'))
    .map((spec) => {
      const base = spec.startsWith('@/') ? path.posix.join('src', spec.slice(2)) : path.posix.join(path.posix.dirname(file), spec);
      const hit = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`, base].find((p) => existsSync(p));
      if (!hit) throw new Error(`${file} imports ${spec}, which is not a file`);
      return hit;
    });
}

function reachable(entries: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...localImports(file));
  }
  return seen;
}

describe('request-time modules', () => {
  it('FR-114 the 404 inside the shell has its two route files', () => {
    for (const file of REQUEST_TIME) expect(existsSync(file), file).toBe(true);
  });

  it('FR-272 the shell layout and the 404 inside the shell reach no content reader', () => {
    const files = reachable(REQUEST_TIME.filter((file) => existsSync(file)));
    expect(files.has('src/shell/builtData.ts')).toBe(true);
    for (const reader of CONTENT_READERS) expect(files.has(reader), reader).toBe(false);
  });
});
