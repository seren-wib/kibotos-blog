import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { buildSearchIndex } = await import('../../../scripts/generate-search-index');
const { getPosts } = await import('../../../src/content/posts');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('buildSearchIndex', () => {
  it('FR-83 buildSearchIndex includes body text per locale', async () => {
    const kr = await buildSearchIndex(await getPosts('kr'));
    const en = await buildSearchIndex(await getPosts('en'));
    const krBasics = kr.posts.find((p) => p.path === '/kr/blog/dev/git/git-basics/');
    expect(krBasics).toMatchObject({ title: 'Git 기초', summary: 'commit, branch, merge를 처음부터 본다.' });
    expect(krBasics?.text).toContain('zebrafish');
    expect(kr.posts.some((p) => p.text.includes('narwhal'))).toBe(false);
    expect(en.posts.some((p) => p.text.includes('narwhal'))).toBe(true);
    expect(en.posts.some((p) => p.text.includes('zebrafish'))).toBe(false);
    expect(kr.posts).toHaveLength(8);
    expect(kr.vocab).toContain('zebrafish');
    expect(kr.vocab).not.toContain('a');
    expect(new Set(kr.vocab).size).toBe(kr.vocab.length);
  });
});
