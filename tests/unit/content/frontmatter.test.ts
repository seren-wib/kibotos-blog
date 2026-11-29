import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { parseFrontmatter } = await import('../../../src/content/frontmatter');
const { ContentCheckError } = await import('../../../src/content/types');

describe('parseFrontmatter', () => {
  it('FR-136 parseFrontmatter reads the eight frontmatter values', () => {
    const raw = [
      '---',
      'title: Title',
      'date: 2026-11-20',
      'lastmod: 2026-11-25',
      'tags: [git, linux]',
      'summary: Summary.',
      'draft: false',
      'level: 2',
      'aiGenerated: true',
      '---',
      '',
      'Body.',
    ].join('\n');
    const { data, body } = parseFrontmatter(raw, 'a.mdx');
    expect(data).toEqual({
      title: 'Title',
      date: '2026-11-20',
      lastmod: '2026-11-25',
      tags: ['git', 'linux'],
      summary: 'Summary.',
      draft: false,
      level: 2,
      aiGenerated: true,
    });
    expect(body.trim()).toBe('Body.');
    expect(parseFrontmatter('---\ntitle: T\ndate: 2026-01-01\n---\n', 'b.mdx').data).toEqual({
      title: 'T',
      date: '2026-01-01',
      lastmod: null,
      tags: [],
      summary: '',
      draft: false,
      level: null,
      aiGenerated: false,
    });
  });

  it('FR-170 parseFrontmatter fails with the file name when title is missing', () => {
    const run = () => parseFrontmatter('---\ndate: 2026-01-01\n---\n', 'blog/kr/a/b/c.mdx');
    expect(run).toThrow(ContentCheckError);
    try {
      run();
    } catch (error) {
      const [first] = (error as InstanceType<typeof ContentCheckError>).errors;
      expect(first.file).toBe('blog/kr/a/b/c.mdx');
      expect(first.message).toContain('title');
    }
    expect(() => parseFrontmatter('---\ntitle: T\ndate: 2026-01-01\nlevel: 4\n---\n', 'd.mdx')).toThrow(/level/);
  });
});
