import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import rehypeStringify from 'rehype-stringify';
import { remark } from 'remark';
import remarkRehype from 'remark-rehype';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { compilePost } = await import('../../../src/content/mdx');
const { getPost } = await import('../../../src/content/posts');
const { remarkGlossaryLinks } = await import('../../../src/content/remark-glossary-links');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

async function render() {
  const post = (await getPost('kr', 'dev', 'git', 'git-basics'))!;
  const { Body, headings, text } = await compilePost(post);
  return { html: renderToStaticMarkup(createElement(Body)), headings, text };
}

describe('compilePost', () => {
  it('FR-59 compilePost returns headings in document order', async () => {
    const { html, headings } = await render();
    expect(headings.map((h) => [h.depth, h.text])).toEqual([
      [2, '0. 들어가며'],
      [2, '1. commit'],
      [3, '1.1 해시'],
      [2, '2. branch'],
    ]);
    for (const h of headings) expect(html).toContain(`id="${h.id}"`);
  });

  it('FR-62 compilePost highlights code blocks', async () => {
    const { html } = await render();
    expect(html).toMatch(/<code class="[^"]*language-js/);
    expect(html).toContain('class="token keyword"');
  });

  it('FR-157 compilePost puts the file name above a titled code block', async () => {
    const { html } = await render();
    expect(html).toMatch(/<div class="remark-code-title">app\.js<\/div>\s*<pre/);
    expect(html).not.toContain('js:app.js');
  });

  it('FR-64 compilePost renders inline and block math as KaTeX', async () => {
    const { html, text } = await render();
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
    // The search text keeps code and math (SDD 4.5.1), and has no markup.
    expect(text).toContain('zebrafish');
    expect(text).toContain('const answer = 42;');
    expect(text).not.toContain('<');
  });
});

describe('remarkGlossaryLinks', () => {
  it('FR-138, FR-68 remarkGlossaryLinks turns glossary links into marked term links', async () => {
    const known = new Map([['api', 'a']]);
    const html = String(
      await remark()
        .use(remarkGlossaryLinks, { locale: 'en', known, file: 'x.mdx' })
        .use(remarkRehype)
        .use(rehypeStringify)
        .process('[API](glossary:api) and [web](https://example.com)'),
    );
    expect(html).toContain('<a href="/en/glossary/#api" class="gl" data-term="api" data-letter="a">API</a>');
    expect(html).toContain('<a href="https://example.com">web</a>');
    const processor = remark().use(remarkGlossaryLinks, { locale: 'en', known, file: 'x.mdx' });
    await expect(processor.run(processor.parse('[N](glossary:nope)'))).rejects.toThrow(/x\.mdx.*nope/);
  });
});
