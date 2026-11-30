#!/usr/bin/env node
// Published posts the build wrote (SDD 4.9.2). Drafts are already absent from these lists.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { isDirect } from './direct.mjs';

/**
 * @param {string} publicDir
 * @returns {Promise<{ kr: number, en: number }>}
 */
export async function postCount(publicDir) {
  const read = async (rel) => JSON.parse(await readFile(path.join(publicDir, rel), 'utf8'));
  const kr = await read('data/kr/posts.json');
  const en = await read('data/en/posts.json');
  if (!Array.isArray(kr) || !Array.isArray(en)) throw new Error('posts.json is not a list');
  return { kr: kr.length, en: en.length };
}

if (isDirect(import.meta)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: post-count.mjs <public dir>');
    process.exit(2);
  }
  try {
    const count = await postCount(dir);
    console.log(`posts: ${count.kr} kr, ${count.en} en`);
  } catch (error) {
    console.error(`post-count: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
