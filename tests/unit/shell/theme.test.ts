import { describe, expect, it } from 'vitest';
import { resolveTheme, themeInitScript } from '../../../src/shell/theme';

// Runs the inline script against a fake document, storage and media query.
function runInit(stored: string | null | Error, systemDark: boolean) {
  const attrs: Record<string, string> = {};
  const localStorage = {
    getItem: () => {
      if (stored instanceof Error) throw stored;
      return stored;
    },
  };
  const document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } };
  const matchMedia = () => ({ matches: systemDark });
  new Function('localStorage', 'document', 'matchMedia', themeInitScript())(localStorage, document, matchMedia);
  return attrs['data-theme'];
}

describe('theme', () => {
  it('FR-108, FR-110 resolveTheme uses the chosen mode or the system setting', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('FR-109 themeInitScript sets data-theme from localStorage before the first paint', () => {
    expect(runInit('dark', false)).toBe('dark');
    expect(runInit('light', true)).toBe('light');
    expect(runInit('system', true)).toBe('dark');
    expect(runInit(null, false)).toBe('light');
    expect(runInit('bogus', true)).toBe('dark');
  });

  it('FR-109 themeInitScript falls back to the system setting when storage is blocked', () => {
    expect(runInit(new Error('SecurityError'), true)).toBe('dark');
  });

  it('FR-109 themeInitScript is the same string on every build', () => {
    expect(themeInitScript()).toBe(themeInitScript());
  });
});
