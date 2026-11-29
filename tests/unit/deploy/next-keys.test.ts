import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, it } from 'vitest';

// The image layer scan allows the keys Next.js writes on every build (.gitleaks.toml, STP 3.9) because the blog
// uses neither draft mode nor Server Actions. The image is public, so those keys must stay unused.
async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(full)));
    else if (/\.(?:ts|tsx|js|jsx|mjs)$/.test(entry.name)) files.push(full);
  }
  return files;
}

it('NFR-42 the source uses neither draft mode nor server actions', async () => {
  const offenders: string[] = [];
  for (const file of await sourceFiles('src')) {
    const text = await readFile(file, 'utf8');
    if (/\bdraftMode\b/.test(text) || /['"]use server['"]/.test(text)) offenders.push(file);
  }
  expect(offenders).toEqual([]);
});
