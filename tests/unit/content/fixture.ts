import { cpSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// The fixture content folder (NFR-25). Tests never read real content.
export const FIXTURE_DIR = path.resolve('tests/fixtures/content');

// A copy of the fixture with extra files, for inputs that must fail the checks.
export function brokenCopy(extra: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'kibotos-content-'));
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  for (const [file, text] of Object.entries(extra)) {
    const target = path.join(dir, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  return dir;
}
