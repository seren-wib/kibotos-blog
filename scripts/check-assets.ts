// `npm run check:assets` (NFR-22, STP 3.8): every picture, font and cursor that git holds under public/ has a
// row in docs/assets.md. Files the build writes are ignored by git, so they are not looked at.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isMain } from './lib';

// License texts that travel with the fonts are not assets.
const ASSET = /\.(png|jpe?g|gif|webp|avif|svg|ico|cur|ani|woff2?|ttf|otf)$/i;

export const isAsset = (file: string) => ASSET.test(file);

export const trackedPublicFiles = (): string[] =>
  execFileSync('git', ['ls-files', '-z', '--', 'public'], { encoding: 'utf8' }).split('\0').filter(Boolean);

// The paths in the first cell of a table row. The hash table says nothing about source or license.
function listedFiles(markdown: string): Set<string> {
  const listed = new Set<string>();
  for (const section of markdown.split(/^(?=## )/m)) {
    if (section.startsWith('## SHA-256')) continue;
    for (const [, file] of section.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)) listed.add(file);
  }
  return listed;
}

export function missingAssets(files: string[], markdown: string): string[] {
  const listed = listedFiles(markdown);
  return files.filter((file) => isAsset(file) && !listed.has(file));
}

if (isMain(import.meta)) {
  const files = trackedPublicFiles();
  const missing = missingAssets(files, readFileSync('docs/assets.md', 'utf8'));
  for (const file of missing) console.error(`${file}: not in docs/assets.md`);
  console.log(`check:assets: ${files.filter(isAsset).length} assets under public/, ${missing.length} missing`);
  if (missing.length) process.exitCode = 1;
}
