#!/usr/bin/env node
// Copies the previous images' own `.next/static` files into the new build without replacing
// a file the new build produced (SDD 4.9.2 step 6, FR-276). A file that image only carried
// forward is not in its static-own.txt, so it stops after two generations.
import { copyFile, mkdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { isDirect } from './direct.mjs';

/** @param {string} file */
async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} dest the new build's `.next/static`
 * @param {{ dir: string, own: string }[]} previous each image's static dir and its static-own.txt
 */
export async function mergeStatic(dest, previous) {
  for (const { dir, own } of previous) {
    const list = (await readFile(own, 'utf8'))
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    for (const rel of list) {
      if (rel.includes('..') || path.isAbsolute(rel) || rel.startsWith('/')) {
        throw new Error(`static-own path escapes: ${rel}`);
      }
      const target = path.join(dest, rel);
      if (await exists(target)) continue;
      const source = path.join(dir, rel);
      if (!(await exists(source))) throw new Error(`static-own lists ${rel}, which is not in ${dir}`);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(source, target);
    }
  }
}

if (isDirect(import.meta)) {
  const dest = process.argv[2];
  if (!dest) {
    console.error('usage: merge-static.mjs <dest static> [<previous static> <static-own.txt>]...');
    process.exit(2);
  }
  /** @type {{ dir: string, own: string }[]} */
  const previous = [];
  for (let i = 3; i < process.argv.length; i += 2) {
    const own = process.argv[i + 1];
    if (!own) {
      console.error('usage: merge-static.mjs <dest static> [<previous static> <static-own.txt>]...');
      process.exit(2);
    }
    previous.push({ dir: process.argv[i], own });
  }
  try {
    await mergeStatic(dest, previous);
  } catch (error) {
    console.error(`merge-static: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
