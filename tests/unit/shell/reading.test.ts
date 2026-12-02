import { describe, expect, it } from 'vitest';
import { DEFAULT_READING, READING_FONTS, READING_SIZES, readingInitScript } from '../../../src/shell/reading';

// Runs the inline script against a fake document and storage.
function runInit(stored: Record<string, string> | Error) {
  const attrs: Record<string, string> = {};
  const localStorage = {
    getItem: (key: string) => {
      if (stored instanceof Error) throw stored;
      return stored[key] ?? null;
    },
  };
  const document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } };
  new Function('localStorage', 'document', readingInitScript())(localStorage, document);
  return attrs;
}

describe('reading settings', () => {
  it('FR-289, FR-290 the settings list five fonts and four sizes with Noto Sans KR and 16 first as defaults', () => {
    expect(READING_FONTS).toEqual(['noto-sans-kr', 'ibm-plex-sans-kr', 'nanum-gothic', 'nanum-myeongjo', 'galmuri11']);
    expect(READING_SIZES).toEqual(['14', '16', '18', '20']);
    expect(DEFAULT_READING).toEqual({ font: 'noto-sans-kr', size: '16' });
  });

  it('FR-291 readingInitScript applies the stored font and size before first paint', () => {
    expect(runInit({ 'reading-font': 'nanum-gothic', 'reading-size': '20' })).toEqual({
      'data-reading-font': 'nanum-gothic',
      'data-reading-size': '20',
    });
    expect(runInit({ 'reading-size': '14' })).toEqual({ 'data-reading-size': '14' });
  });

  it('FR-291 readingInitScript sets nothing for unknown values or blocked storage', () => {
    expect(runInit({ 'reading-font': 'comic-sans', 'reading-size': '99' })).toEqual({});
    expect(runInit({})).toEqual({});
    expect(runInit(new Error('SecurityError'))).toEqual({});
  });

  it('FR-291 readingInitScript is the same string on every build', () => {
    expect(readingInitScript()).toBe(readingInitScript());
  });
});
