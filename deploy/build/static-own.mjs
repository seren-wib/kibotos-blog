#!/usr/bin/env node
// The `.next/static` files this build produced, one relative path per line (SDD 4.9.2 step 4).
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isDirect } from './direct.mjs';

/**
 * @param {string} nextDir the build's `.next` directory
 * @returns {Promise<string[]>}
 */
export async function writeStaticOwn(nextDir) {
  const root = path.join(nextDir, 'static');
  /** @type {string[]} */
  const files = [];
  async function walk(rel) {
    let entries;
    try {
      entries = await readdir(path.join(root, rel), { withFileTypes: true });
    } catch (error) {
      if (error && /** @type {{ code?: string }} */ (error).code === 'ENOENT') return;
      throw error;
    }
    for (const entry of entries) {
      const child = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(child);
      else if (entry.isFile()) files.push(child);
    }
  }
  await walk('');
  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  await mkdir(nextDir, { recursive: true });
  await writeFile(path.join(nextDir, 'static-own.txt'), files.length === 0 ? '' : `${files.join('\n')}\n`);
  return files;
}

if (isDirect(import.meta)) {
  const nextDir = process.argv[2];
  if (!nextDir) {
    console.error('usage: static-own.mjs < .next directory >');
    process.exit(2);
  }
  try {
    await writeStaticOwn(nextDir);
  } catch (error) {
    console.error(`static-own: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
