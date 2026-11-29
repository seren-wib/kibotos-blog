import { describe, expect, inject, it } from 'vitest';
import { ENGINES, engineDir } from '../../../src/features/playground/engines';
import { get, html } from './fetch';

// STP 3.3. The playground addresses, the engine files and the post that uses the two embeds.
const LANGS = ['sql', 'html', 'javascript', 'python', 'c', 'cpp'];

describe('playground addresses', () => {
  it('FR-101, FR-158, FR-159 the playground and its six language addresses are 200 with the playground window', async () => {
    for (const locale of ['kr', 'en']) {
      expect(await html(`/${locale}/playground/`), locale).toContain('class="playground-window"');
      for (const lang of LANGS) {
        const page = await html(`/${locale}/playground/${lang}/`);
        expect(page, `${locale} ${lang}`).toContain('class="playground-window"');
        expect(page, `${locale} ${lang}`).toContain(`data-lang="${lang}"`);
      }
    }
  });

  it('FR-159 a language outside the six is 404', async () => {
    expect((await get('/kr/playground/rust/')).status).toBe(404);
    expect((await get('/kr/playground/sql/extra/')).status).toBe(404);
  });

  it('FR-161 the server HTML of the C address carries the Compiler Explorer notice', async () => {
    expect(await html('/kr/playground/c/')).toContain('코드가 Compiler Explorer(godbolt.org)로 전송됩니다');
    expect(await html('/kr/playground/python/')).not.toContain('godbolt.org)로 전송됩니다');
  });
});

describe('playground engines', () => {
  it('NFR-10, FR-100 sql.js and Pyodide are served from this site with the immutable cache rule', async () => {
    const files = [
      ...ENGINES['sql.js'].files.map((f) => engineDir('sql.js') + f),
      ...ENGINES.pyodide.files.map((f) => engineDir('pyodide') + f),
    ];
    for (const file of files) {
      // HEAD: the status and headers are enough; 14 MB of bodies would slow the other build tests.
      const response = await fetch(`${inject('baseUrl')}${file}`, { method: 'HEAD' });
      expect(response.status, file).toBe(200);
      expect(response.headers.get('cache-control'), file).toBe('public, max-age=31536000, immutable');
    }
  });
});

describe('post embeds', () => {
  it('FR-67 a post with SortVisualizer and SqlPlayground builds', async () => {
    for (const locale of ['kr', 'en']) {
      const page = await html(`/${locale}/blog/cs-fundamentals/data-structures/ch10-heap/`);
      expect(page, locale).toContain('class="sql-playground"');
      expect(page, locale).toContain('class="sort-visualizer"');
      expect(page, locale).not.toContain('data-embed=');
    }
  });
});
