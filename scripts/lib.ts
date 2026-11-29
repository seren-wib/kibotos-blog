import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Site values the build scripts write into feeds and the sitemap. The description is the old blog's
// siteMetadata description until the site settings in src/data/ hold one (SRS 7.1, FR-214).
export const SITE = {
  url: 'https://kibotos.dev',
  title: 'kibotos.dev',
  description:
    "A developer's notebook — deep dives into computer science coursework, from networks and operating systems to cloud computing and software engineering, alongside hands-on notes from real projects, debugging sessions and tools I build along the way.",
};

// The hreflang of each locale (FR-163).
export const LANG = { kr: 'ko', en: 'en' } as const;

export const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// True when this module is the script node was started with, not an import.
export function isMain(meta: ImportMeta): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  const norm = (p: string) => (process.platform === 'win32' ? p.toLowerCase() : p);
  return norm(path.resolve(fileURLToPath(meta.url))) === norm(path.resolve(entry));
}

// Writes `rel` under `out` and returns `rel`. A failed write fails the build (SDD 4.7.7).
export async function writeOut(out: string, rel: string, content: string): Promise<string> {
  const file = path.join(out, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return rel;
}

// `--out <dir>`, else public/.
export function outDir(argv = process.argv.slice(2)): string {
  const at = argv.indexOf('--out');
  return path.resolve(at >= 0 && argv[at + 1] ? argv[at + 1] : 'public');
}
