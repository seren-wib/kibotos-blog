import { describe, expect, it } from 'vitest';
import { otherLocalePath, preferredLocale } from '../../../src/shell/locale';

describe('locale', () => {
  it('FR-103 otherLocalePath swaps only the first segment', () => {
    expect(otherLocalePath('/kr/', 'en', false)).toBe('/en/');
    expect(otherLocalePath('/kr/glossary/', 'en', false)).toBe('/en/glossary/');
    expect(otherLocalePath('/en/blog/dev/', 'kr', false)).toBe('/kr/blog/dev/');
    expect(otherLocalePath('/en/blog/dev/git/', 'kr', false)).toBe('/kr/blog/dev/git/');
    expect(otherLocalePath('/kr/blog/dev/git/branch-basics/', 'en', true)).toBe('/en/blog/dev/git/branch-basics/');
  });

  it('FR-104 otherLocalePath goes to the home of the other language for a post with no translation', () => {
    expect(otherLocalePath('/kr/blog/dev/git/branch-basics/', 'en', false)).toBe('/en/');
  });

  it('FR-103 otherLocalePath keeps the address when the target is the current language', () => {
    expect(otherLocalePath('/kr/posts/', 'kr', false)).toBe('/kr/posts/');
  });

  it('FR-129 preferredLocale picks kr when Korean is accepted', () => {
    expect(preferredLocale('ko-KR,ko;q=0.9,en-US;q=0.8')).toBe('kr');
    expect(preferredLocale('en-US,en;q=0.9,ko;q=0.5')).toBe('kr');
    expect(preferredLocale('KO')).toBe('kr');
  });

  it('FR-129 preferredLocale picks en otherwise', () => {
    expect(preferredLocale('en-US,en;q=0.9')).toBe('en');
    expect(preferredLocale('ja,ko;q=0')).toBe('en');
    expect(preferredLocale('')).toBe('en');
    expect(preferredLocale(null)).toBe('en');
  });
});
