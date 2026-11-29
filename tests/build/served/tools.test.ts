import { describe, expect, it } from 'vitest';
import { get, html } from './fetch';

// STP 3.3. The glossary and search result addresses and the data files their windows fetch.
describe('glossary address', () => {
  it('FR-152 /kr/glossary/ and /en/glossary/ are 200 with the glossary window', async () => {
    for (const path of ['/kr/glossary/', '/en/glossary/']) {
      const page = await html(path);
      expect(page, path).toContain('class="glossary-window"');
    }
  });

  it('FR-74, FR-81 the server HTML has the letter sections with the merged fixture counts', async () => {
    const page = await html('/kr/glossary/');
    for (const head of ['0-9 (1)', 'A (2)', 'K (1)', 'T (1)', 'B (0)']) expect(page).toContain(head);
  });

  it('FR-75 the server HTML draws no term entry', async () => {
    expect(await html('/kr/glossary/')).not.toContain('class="term-entry"');
  });

  it('FR-76, FR-79 the letter files and names.json are served', async () => {
    const a = (await (await get('/data/glossary/a.json')).json()) as { slug: string }[];
    expect(a.map((t) => t.slug)).toEqual(['api', 'array']);
    const names = (await (await get('/data/glossary/names.json')).json()) as string[][];
    expect(names).toContainEqual(['tailscale', 'Tailscale', 't']);
  });
});

describe('search address', () => {
  it('FR-152 /kr/search/?q=tailscale is 200 with the search window', async () => {
    expect(await html('/kr/search/?q=tailscale')).toContain('class="search-window"');
  });

  it('DR-11 the search address is noindex', async () => {
    const page = await html('/kr/search/');
    expect(page).toMatch(/<meta name="robots" content="noindex[^"]*"/);
  });

  it('FR-83 each language has its search index', async () => {
    for (const locale of ['kr', 'en']) expect((await get(`/data/${locale}/search.json`)).status, locale).toBe(200);
  });
});
