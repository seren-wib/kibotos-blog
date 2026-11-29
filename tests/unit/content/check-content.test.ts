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
});
