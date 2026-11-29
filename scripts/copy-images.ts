import { copyFile, mkdir, readdir, stat, utimes } from 'node:fs/promises';
import path from 'node:path';
import { _contentDir } from '../src/content/posts';
import { isMain } from './lib';

async function files(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const found: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) found.push(...(await files(full)));
    else if (e.isFile()) found.push(full);
  }
  return found;
}

// <CONTENT_DIR>/images -> public/static/images as real files, not a link, so the image holds them (SDD 4.7.1).
// A file with the same size and modification time is skipped. Returns the number of files copied.
export async function copyImages(from = path.join(_contentDir(), 'images'), to = path.resolve('public/static/images')) {
  let copied = 0;
  for (const source of await files(from)) {
    const target = path.join(to, path.relative(from, source));
    const [s, t] = await Promise.all([stat(source), stat(target).catch(() => null)]);
    if (t && t.size === s.size && Math.trunc(t.mtimeMs) === Math.trunc(s.mtimeMs)) continue;
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
    await utimes(target, s.atime, s.mtime);
    copied++;
  }
  return copied;
}

if (isMain(import.meta)) {
  console.log(`copy-images: ${await copyImages()} file(s) copied`);
}
