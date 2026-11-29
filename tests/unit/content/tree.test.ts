import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { getTree } = await import('../../../src/content/tree');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('getTree', () => {
  it('FR-140 getTree keeps the tree order and falls back to folder names', async () => {
    const tree = await getTree('kr');
    expect(tree.map((n) => n.key)).toEqual(['dev', 'cs-fundamentals', 'projects', 'notes']);
    expect(tree.map((n) => n.label)).toEqual(['개발', 'CS 기초', '프로젝트', 'notes']);
    const dev = tree[0];
    expect(dev.path).toBe('/kr/blog/dev/');
    expect(dev.children.map((c) => [c.key, c.label, c.count])).toEqual([
      ['git', 'Git', 2],
      ['docker', 'Docker', 0],
      ['linux', 'linux', 1],
    ]);
    expect(dev.children[1].path).toBe('/kr/blog/dev/docker/');
    expect((await getTree('en'))[0].label).toBe('Dev');
  });

  it('FR-3 getTree counts published posts per parent category', async () => {
    const tree = await getTree('kr');
    const counts = Object.fromEntries(tree.map((n) => [n.key, n.count]));
    // cs-fundamentals/os holds only a draft.
    expect(counts).toEqual({ dev: 3, 'cs-fundamentals': 3, projects: 1, notes: 1 });
    expect(tree[1].children.find((c) => c.key === 'os')?.count).toBe(0);
  });
});
