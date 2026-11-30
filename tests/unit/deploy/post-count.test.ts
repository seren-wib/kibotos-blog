import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { postCount } from '../../../deploy/build/post-count.mjs';

let dir: string;

afterEach(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe('postCount', () => {
  it('FR-272 postCount reads the published post lists', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'post-count-'));
    await mkdir(path.join(dir, 'data/kr'), { recursive: true });
    await mkdir(path.join(dir, 'data/en'), { recursive: true });
    await writeFile(path.join(dir, 'data/kr/posts.json'), '[{},{}]');
    await writeFile(path.join(dir, 'data/en/posts.json'), '[{}]');
    expect(await postCount(dir)).toEqual({ kr: 2, en: 1 });
  });
});
