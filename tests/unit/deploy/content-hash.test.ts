import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentHash, imageTag } from '../../../deploy/build/content-hash.mjs';

const script = path.resolve('deploy/build/content-hash.mjs');

const files: [string, string][] = [
  ['blog/kr/cs/os/ch1.mdx', '---\ntitle: one\n---\nbody\n'],
  ['glossary/a.jsonl', '{"slug":"api"}\n'],
  ['category-tree.json', '{}\n'],
];

async function makeContent(root: string, order: [string, string][]) {
  for (const [file, body] of order) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), body);
  }
}

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'content-hash-'));
  await makeContent(path.join(dir, 'a'), files);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('contentHash', () => {
  it('FR-273 contentHash is the same for the same files in any order', async () => {
    await makeContent(path.join(dir, 'b'), [...files].reverse());
    const hash = await contentHash(path.join(dir, 'a'));
    expect(hash).toMatch(/^[0-9a-f]{7}$/);
    expect(await contentHash(path.join(dir, 'b'))).toBe(hash);
  });

  it('FR-273 contentHash changes when one file changes or moves', async () => {
    const root = path.join(dir, 'a');
    const first = await contentHash(root);
    await writeFile(path.join(root, 'glossary/a.jsonl'), '{"slug":"apj"}\n');
    const changed = await contentHash(root);
    expect(changed).not.toBe(first);
    await rename(path.join(root, 'blog/kr/cs/os/ch1.mdx'), path.join(root, 'blog/kr/cs/os/ch2.mdx'));
    expect(await contentHash(root)).not.toBe(changed);
  });

  it('FR-273 content-hash.mjs prints the hash and fails on a missing folder', async () => {
    const printed = execFileSync(process.execPath, [script, path.join(dir, 'a')], { encoding: 'utf8' });
    expect(printed).toBe(`${await contentHash(path.join(dir, 'a'))}\n`);
    expect(() => execFileSync(process.execPath, [script, path.join(dir, 'missing')], { stdio: 'pipe' })).toThrow();
  });
});

describe('imageTag', () => {
  // SDD 10.2 `image.tagPattern`.
  const tagPattern = /^[0-9a-f]{7}-[0-9a-f]{7}$/;

  it('FR-273 imageTag is the code sha7 and the content hash7 joined by a dash', () => {
    const sha = '3d3c42e5aac5ba805825da76410c181273ba90b1';
    const tag = imageTag(sha, 'a1b2c3d');
    expect(tag).toBe('3d3c42e-a1b2c3d');
    expect(tag).toMatch(tagPattern);
    expect('latest-build').not.toMatch(tagPattern);
    expect(() => imageTag('not-a-sha', 'a1b2c3d')).toThrow();
    expect(() => imageTag(sha, 'A1B2C3')).toThrow();
  });
});
