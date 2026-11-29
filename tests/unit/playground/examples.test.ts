import { describe, expect, it } from 'vitest';
import { examples, LANG_NAMES } from '../../../src/data/playground';
import { LANGS } from '../../../src/features/playground/types';

// STP 2, the playground example code (SDD 4.6.4, src/data/playground.ts).
describe('playground examples', () => {
  it('FR-97 there are six languages, each with a name and example code', () => {
    expect([...LANGS]).toEqual(['sql', 'html', 'javascript', 'python', 'c', 'cpp']);
    for (const lang of LANGS) {
      expect(LANG_NAMES[lang], lang).toBeTruthy();
      expect(examples[lang].trim().length, lang).toBeGreaterThan(0);
    }
    expect(new Set(LANGS.map((l) => examples[l])).size).toBe(6);
  });

  it('FR-99 each example ends with a newline', () => {
    for (const lang of LANGS) expect(examples[lang].endsWith('\n'), lang).toBe(true);
  });
});
