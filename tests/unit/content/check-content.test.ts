import { beforeEach, describe, expect, it, vi } from 'vitest';
import { brokenCopy, FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { collectErrors } = await import('../../../scripts/check-content');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

const post = (title: string, body = '') => `---\ntitle: ${title}\ndate: 2026-11-01\n---\n\n${body}\n`;

describe('collectErrors', () => {
  it('FR-171 collectErrors reports both file paths for a duplicate slug', async () => {
    expect(await collectErrors()).toEqual([]);
    process.env.CONTENT_DIR = brokenCopy({
      'blog/kr/dev/linux/git-rebase.mdx': post('Duplicate'),
      'blog/kr/dev/git/untitled.mdx': '---\ndate: 2026-11-01\n---\n',
    });
    const errors = await collectErrors();
    const duplicate = errors.find((e) => e.message.includes('git-rebase'));
    expect(duplicate?.message).toContain('blog/kr/dev/git/git-rebase.mdx');
    expect(duplicate?.message).toContain('blog/kr/dev/linux/git-rebase.mdx');
    // Every check runs; the first error does not stop the rest.
    expect(errors.some((e) => e.file === 'blog/kr/dev/git/untitled.mdx' && e.message.includes('title'))).toBe(true);
  });

  it('FR-139 collectErrors reports the file and slug of an unknown glossary link', async () => {
    process.env.CONTENT_DIR = brokenCopy({
      'blog/en/dev/git/unknown-term.mdx': post('Unknown', '[Nope](glossary:no-such-term) ![x](/static/images/missing.png)'),
    });
    const errors = await collectErrors();
    expect(errors).toContainEqual(
      expect.objectContaining({ file: 'blog/en/dev/git/unknown-term.mdx', message: expect.stringContaining('no-such-term') }),
    );
    expect(errors).toContainEqual(
      expect.objectContaining({ file: 'blog/en/dev/git/unknown-term.mdx', message: expect.stringContaining('/static/images/missing.png') }),
    );
  });

  it('FR-66 collectErrors ignores backtick image examples and still reports a missing file', async () => {
    const body = [
      '경로는 `public/static/images/<slug>/<name>.svg`다.',
      '저장은 `public/static/images/<slug>/`.',
      '블로그 레포의 `public/static/images/` grep이다.',
      '![x](/static/images/missing.png)',
    ].join('\n\n');
    process.env.CONTENT_DIR = brokenCopy({ 'blog/kr/side-projects/skills/examples.mdx': post('Examples', body) });
    const images = (await collectErrors()).filter(
      (e) => e.file === 'blog/kr/side-projects/skills/examples.mdx' && e.message.includes('image not in'),
    );
    expect(images.map((e) => e.message)).toEqual(['image not in the content folder: /static/images/missing.png']);
  });

  it('NFR-20 collectErrors reports site links that are neither built nor a legacy redirect source', async () => {
    const links = [
      '[a](/kr/blog/dev/git/git-rebase/)',
      '[b](/kr/blog/dev/git/git-rebase#sec)',
      '[c](/kr/blog/dev/)',
      '[d](/en/glossary/#rebase)',
      '[e](/kr/playground/python/)',
      '[f](/kr/blog/category/git/)',
      '<a href="/kr/about/">g</a>',
      '[broken](/kr/blog/dev/git/no-such-post/)',
      '<a href="/en/nowhere">broken</a>',
    ].join('\n\n');
    process.env.CONTENT_DIR = brokenCopy({ 'blog/kr/dev/git/links.mdx': post('Links', links) });
    const errors = (await collectErrors()).filter((e) => e.file === 'blog/kr/dev/git/links.mdx');
    expect(errors.map((e) => e.message)).toEqual([
      'site link is not a built address or a legacy redirect: /kr/blog/dev/git/no-such-post/',
      'site link is not a built address or a legacy redirect: /en/nowhere',
    ]);
  });
});
