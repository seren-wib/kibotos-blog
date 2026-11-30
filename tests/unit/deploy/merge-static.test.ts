import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mergeStatic } from '../../../deploy/build/merge-static.mjs';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'merge-static-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function tree(root: string, files: Record<string, string>) {
  await mkdir(root, { recursive: true });
  for (const [rel, body] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, rel)), { recursive: true });
    await writeFile(path.join(root, rel), body);
  }
}

async function own(file: string, lines: string[]) {
  await writeFile(file, `${lines.join('\n')}\n`);
}

describe('mergeStatic', () => {
  it('FR-276 mergeStatic copies the files the two previous images built without overwriting', async () => {
    const dest = path.join(dir, 'new');
    const first = path.join(dir, 'first');
    const second = path.join(dir, 'second');
    await tree(dest, { 'chunks/new.js': 'new', 'chunks/same.js': 'from-new' });
    await tree(first, { 'chunks/old-1.js': 'one', 'chunks/same.js': 'from-first' });
    await tree(second, { 'chunks/old-2.js': 'two', 'chunks/same.js': 'from-second' });
    await own(path.join(dir, 'first.txt'), ['chunks/old-1.js', 'chunks/same.js']);
    await own(path.join(dir, 'second.txt'), ['chunks/old-2.js', 'chunks/same.js']);

    await mergeStatic(dest, [
      { dir: first, own: path.join(dir, 'first.txt') },
      { dir: second, own: path.join(dir, 'second.txt') },
    ]);

    expect(await readFile(path.join(dest, 'chunks/old-1.js'), 'utf8')).toBe('one');
    expect(await readFile(path.join(dest, 'chunks/old-2.js'), 'utf8')).toBe('two');
    expect(await readFile(path.join(dest, 'chunks/same.js'), 'utf8')).toBe('from-new');
    expect(await readFile(path.join(dest, 'chunks/new.js'), 'utf8')).toBe('new');
  });

  it('FR-276 mergeStatic stops at three builds of files', async () => {
    const dest = path.join(dir, 'new');
    const previous = path.join(dir, 'prev');
    await tree(dest, { 'chunks/new.js': 'new' });
    // `carried.js` was copied in by that image and is not in its static-own.txt.
    await tree(previous, { 'chunks/own.js': 'own', 'chunks/carried.js': 'older' });
    await own(path.join(dir, 'own.txt'), ['chunks/own.js']);

    await mergeStatic(dest, [{ dir: previous, own: path.join(dir, 'own.txt') }]);

    expect(await readFile(path.join(dest, 'chunks/own.js'), 'utf8')).toBe('own');
    await expect(readFile(path.join(dest, 'chunks/carried.js'), 'utf8')).rejects.toThrow();
  });

  it('FR-276 mergeStatic leaves the new build unchanged when there is no previous image', async () => {
    const dest = path.join(dir, 'new');
    await tree(dest, { 'chunks/new.js': 'new' });
    await mergeStatic(dest, []);
    expect(await readFile(path.join(dest, 'chunks/new.js'), 'utf8')).toBe('new');
  });

  it('FR-276 mergeStatic refuses a static-own path that leaves the static directory', async () => {
    const dest = path.join(dir, 'new');
    const previous = path.join(dir, 'prev');
    await tree(dest, { 'chunks/new.js': 'new' });
    await tree(previous, { 'chunks/own.js': 'own' });
    await own(path.join(dir, 'own.txt'), ['../outside.js']);
    await expect(mergeStatic(dest, [{ dir: previous, own: path.join(dir, 'own.txt') }])).rejects.toThrow(/escapes/);
  });
});
