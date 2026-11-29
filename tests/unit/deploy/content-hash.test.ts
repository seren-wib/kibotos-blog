import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentHash } from '../../../deploy/build/content-hash.mjs';

const script = path.resolve('deploy/build/content-hash.mjs');

let dir: string;

async function makeContent(root: string) {
  await mkdir(path.join(root, 'blog/kr/cs/os'), { recursive: true });
  await mkdir(path.join(root, 'glossary'), { recursive: true });
  await writeFile(path.join(root, 'blog/kr/cs/os/ch1.mdx'), '---\ntitle: one\n---\nbody\n');
  await writeFile(path.join(root, 'glossary/a.jsonl'), '{"slug":"api"}\n');
  await writeFile(path.join(root, 'category-tree.json'), '{}\n');
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'content-hash-'));
  await makeContent(path.join(dir, 'a'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('contentHash', () => {
  it('FR-273 the content hash is seven lowercase hex characters', async () => {
    expect(await contentHash(path.join(dir, 'a'))).toMatch(/^[0-9a-f]{7}$/);
  });

  it('FR-273 the same content gives the same hash in another folder', async () => {
    await cp(path.join(dir, 'a'), path.join(dir, 'b'), { recursive: true });
    expect(await contentHash(path.join(dir, 'b'))).toBe(await contentHash(path.join(dir, 'a')));
  });

  it('FR-273 changing one file changes the hash', async () => {
    const before = await contentHash(path.join(dir, 'a'));
    await writeFile(path.join(dir, 'a/glossary/a.jsonl'), '{"slug":"apis"}\n');
    expect(await contentHash(path.join(dir, 'a'))).not.toBe(before);
  });

  it('FR-273 moving a file without changing it changes the hash', async () => {
    const before = await contentHash(path.join(dir, 'a'));
    await rename(path.join(dir, 'a/blog/kr/cs/os/ch1.mdx'), path.join(dir, 'a/blog/kr/cs/os/ch2.mdx'));
    expect(await contentHash(path.join(dir, 'a'))).not.toBe(before);
  });

  it('FR-273 adding a file changes the hash', async () => {
    const before = await contentHash(path.join(dir, 'a'));
    await mkdir(path.join(dir, 'a/images'));
    await writeFile(path.join(dir, 'a/images/x.png'), 'png');
    expect(await contentHash(path.join(dir, 'a'))).not.toBe(before);
  });

  it('FR-273 the command prints the same hash as the function', async () => {
    const printed = execFileSync(process.execPath, [script, path.join(dir, 'a')], { encoding: 'utf8' });
    expect(printed).toBe(`${await contentHash(path.join(dir, 'a'))}\n`);
  });

  it('FR-273 the command fails when the content folder is missing', () => {
    expect(() =>
      execFileSync(process.execPath, [script, path.join(dir, 'missing')], { stdio: 'pipe' }),
    ).toThrow();
  });
});
