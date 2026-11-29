import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// `next start` loads next.config.ts again inside the image, so every local file it imports must be in the
// image, and those files must import nothing themselves (SDD 4.9.1).
const read = (file: string) => readFileSync(file, 'utf8');

const IMPORT = /^\s*(?:import|export)\s[^;]*?\sfrom\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm;

function importsOf(source: string): string[] {
  return [...source.matchAll(IMPORT)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);
}

// A relative import as the repo path of its file.
function localFile(from: string, spec: string): string {
  const base = path.posix.join(path.posix.dirname(from), spec);
  const hit = [base, `${base}.ts`, `${base}/index.ts`].find((p) => existsSync(p));
  if (!hit) throw new Error(`${from} imports ${spec}, which is not a file`);
  return hit;
}

const configFiles = importsOf(read('next.config.ts'))
  .filter((spec) => spec.startsWith('.'))
  .map((spec) => localFile('next.config.ts', spec));

describe('next.config.ts in the image', () => {
  it('FR-272 every local file next.config.ts imports is copied into the image', () => {
    expect(configFiles.length).toBeGreaterThan(0);
    const allowed = read('.dockerignore')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('!'))
      .map((line) => line.slice(1));
    const copied = read('Dockerfile')
      .split('\n')
      .filter((line) => /^COPY\s/.test(line))
      .flatMap((line) => line.trim().split(/\s+/).slice(1, -1));
    for (const file of configFiles) {
      expect(allowed, `.dockerignore lets ${file} in`).toContain(file);
      expect(copied, `Dockerfile copies ${file}`).toContain(file);
    }
  });

  it('FR-272 the files next.config.ts imports import nothing', () => {
    for (const file of configFiles) expect(importsOf(read(file)), file).toEqual([]);
  });
});
