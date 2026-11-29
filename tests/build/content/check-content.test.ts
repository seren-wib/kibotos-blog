import { describe, expect, it } from 'vitest';
import { brokenCopy, FIXTURE_DIR } from '../../unit/content/fixture';
import { npmRun } from './run';

const post = (front: string, body = '') => `---\n${front}\ndate: 2026-11-01\n---\n\n${body}\n`;

describe('check:content', () => {
  it('NFR-25 check:content fails when CONTENT_DIR is not set', () => {
    const { code, output } = npmRun('check:content', undefined);
    expect(code).not.toBe(0);
    expect(output).toContain('CONTENT_DIR');
    expect(npmRun('check:content', FIXTURE_DIR).code).toBe(0);
  });

  it('FR-170 check:content exits non-zero and prints the file for a post without title', () => {
    const dir = brokenCopy({ 'blog/kr/dev/git/untitled.mdx': post('summary: no title') });
    const { code, output } = npmRun('check:content', dir);
    expect(code).not.toBe(0);
    expect(output).toContain('blog/kr/dev/git/untitled.mdx');
  });

  it('FR-171 check:content prints both paths for a duplicate slug', () => {
    const dir = brokenCopy({ 'blog/en/notes/misc/git-basics.mdx': post('title: Twin') });
    const { code, output } = npmRun('check:content', dir);
    expect(code).not.toBe(0);
    expect(output).toContain('blog/en/dev/git/git-basics.mdx');
    expect(output).toContain('blog/en/notes/misc/git-basics.mdx');
  });

  it('FR-139 check:content prints the slug of an unknown glossary link', () => {
    const dir = brokenCopy({ 'blog/kr/dev/git/term.mdx': post('title: Term', '[X](glossary:no-such-term)') });
    const { code, output } = npmRun('check:content', dir);
    expect(code).not.toBe(0);
    expect(output).toContain('blog/kr/dev/git/term.mdx');
    expect(output).toContain('no-such-term');
  });
});
