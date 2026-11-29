import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hangulLiterals, isScreenSource, sourceFiles } from '../../../scripts/check-strings';

// STP 3.8. Screen strings come from the dictionaries only. The sources are read as TypeScript syntax trees.
const found = (source: string) => hangulLiterals('sample.tsx', source).map((hit) => `${hit.line} ${hit.text}`);

describe('check:strings', () => {
  it('NFR-32 check:strings finds string literals, template literals, JSX text and JSX attributes', () => {
    const source = [
      "const a = '글';",
      'const b = `앞 ${a} 중간 ${a} 끝`;',
      'const c = `통째`;',
      'const D = () => (',
      '  <button aria-label="닫기" title={\'메뉴\'}>',
      '    확인',
      '  </button>',
      ');',
    ].join('\n');
    expect(found(source)).toEqual(['1 글', '2 앞', '2 중간', '2 끝', '3 통째', '5 닫기', '5 메뉴', '6 확인']);
  });

  it('NFR-32 check:strings passes comments and sources without Hangul', () => {
    const source = "// 주석\n/** 설명 */\nconst a = 'plain';\nconst D = () => <p>{/* 속 주석 */}text</p>;";
    expect(found(source)).toEqual([]);
  });

  it('NFR-32 check:strings reads the sources under src/ without the dictionaries', () => {
    const files = sourceFiles();
    expect(files).toContain('src/shell/TopBar.tsx');
    expect(files).toContain('src/proxy.ts');
    expect(files.filter((file) => file.startsWith('src/i18n/'))).toEqual([]);
    expect(files.filter((file) => !/\.tsx?$/.test(file))).toEqual([]);
  });

  it('NFR-32 check:strings leaves out the old address table and no other file under src/redirects/', () => {
    expect(isScreenSource('src/redirects/legacy.ts')).toBe(false);
    expect(isScreenSource('src/redirects/notice.tsx')).toBe(true);
    expect(sourceFiles()).not.toContain('src/redirects/legacy.ts');
  });

  it('NFR-32 check:strings leaves out the profile content and no other file under src/data/', () => {
    expect(isScreenSource('src/data/profile.ts')).toBe(false);
    expect(isScreenSource('src/data/site.ts')).toBe(true);
  });

  // The table is left out because no screen draws it. A source under src/ that imports it would change that.
  it('NFR-32 no source under src/ imports the old address table', () => {
    const LEGACY = /['"](?:[^'"]*redirects\/legacy|\.\/legacy)['"]/;
    expect(sourceFiles().filter((file) => LEGACY.test(readFileSync(file, 'utf8')))).toEqual([]);
  });

  it('NFR-32 check:strings finds no Hangul literal outside the dictionaries', () => {
    const hits = sourceFiles().flatMap((file) =>
      hangulLiterals(file, readFileSync(file, 'utf8')).map((hit) => `${file}:${hit.line}`),
    );
    expect(hits).toEqual([]);
  });
});
