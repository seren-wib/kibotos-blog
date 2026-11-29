#!/usr/bin/env node
// Build Job step 2 (SDD 4.9.2): the content half of the image tag `<code sha7>-<content hash7>` (FR-273).
// Lists every file of the content folder as "<relative path> <SHA-256 of the file>", one line per file,
// sorted by relative path with `/` separators, and returns the first 7 hex characters of that list's SHA-256.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * @param {string} root
 * @param {string} [rel]
 * @returns {Promise<string[]>} relative paths with `/` separators
 */
async function listFiles(root, rel = '') {
  const entries = await readdir(path.join(root, rel), { withFileTypes: true });
  /** @type {string[]} */
  const files = [];
  for (const entry of entries) {
    const child = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...(await listFiles(root, child)));
    else if (entry.isFile()) files.push(child);
  }
  return files;
}

/**
 * @param {string} dir content folder
 * @returns {Promise<string>} seven lowercase hex characters
 */
export async function contentHash(dir) {
  const files = (await listFiles(dir)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const list = createHash('sha256');
  for (const file of files) {
    const digest = createHash('sha256').update(await readFile(path.join(dir, file))).digest('hex');
    list.update(`${file} ${digest}\n`);
  }
  return list.digest('hex').slice(0, 7);
}

/**
 * The image tag `<code sha7>-<content hash7>` (FR-273, SDD 10.2 `image.tagPattern`).
 * @param {string} codeSha full or abbreviated commit sha, at least 7 hex characters
 * @param {string} hash7 the result of contentHash
 * @returns {string}
 */
export function imageTag(codeSha, hash7) {
  if (!/^[0-9a-f]{7,40}$/.test(codeSha)) throw new Error(`not a commit sha: ${codeSha}`);
  if (!/^[0-9a-f]{7}$/.test(hash7)) throw new Error(`not a content hash7: ${hash7}`);
  return `${codeSha.slice(0, 7)}-${hash7}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? process.env.CONTENT_DIR;
  if (!dir) {
    console.error('usage: content-hash.mjs <content folder>');
    process.exit(2);
  }
  try {
    console.log(await contentHash(dir));
  } catch (error) {
    console.error(`content-hash: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
