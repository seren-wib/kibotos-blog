import { describe, expect, it } from 'vitest';
import {
  clearConsent,
  readConsent,
  removeAnalyticsCookies,
  writeConsent,
} from '../../../src/shell/consent';

const today = '2026-11-30';

function daysBefore(days: number): string {
  return new Date(Date.parse(`${today}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
}

function memory(throwOn?: 'get' | 'set' | 'remove'): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear() {
      items.clear();
    },
    getItem(key: string) {
      if (throwOn === 'get') throw new Error('denied');
      return items.get(key) ?? null;
    },
    key(index: number) {
      return [...items.keys()][index] ?? null;
    },
    removeItem(key: string) {
      if (throwOn === 'remove') throw new Error('denied');
      items.delete(key);
    },
    setItem(key: string, value: string) {
      if (throwOn === 'set') throw new Error('denied');
      items.set(key, value);
    },
  };
}

describe('readConsent', () => {
  it('FR-255 readConsent returns unset for a missing, broken or unreadable value', () => {
    expect(readConsent(memory(), today)).toBe('unset');

    const broken = memory();
    broken.setItem('consent', '{');
    expect(readConsent(broken, today)).toBe('unset');

    expect(readConsent(memory('get'), today)).toBe('unset');
  });

  it('FR-270 readConsent expires a rejected choice after one year and never an accepted one', () => {
    const storage = memory();
    writeConsent(storage, 'rejected', daysBefore(366));
    expect(readConsent(storage, today)).toBe('unset');

    writeConsent(storage, 'rejected', daysBefore(365));
    expect(readConsent(storage, today)).toBe('rejected');

    writeConsent(storage, 'rejected', daysBefore(364));
    expect(readConsent(storage, today)).toBe('rejected');

    writeConsent(storage, 'accepted', daysBefore(366));
    expect(readConsent(storage, today)).toBe('accepted');
  });
});

describe('writeConsent', () => {
  it('FR-257, FR-258 writeConsent stores the choice with the date and readConsent returns it', () => {
    for (const choice of ['accepted', 'rejected'] as const) {
      const storage = memory();
      writeConsent(storage, choice, today);
      expect(JSON.parse(storage.getItem('consent') ?? '')).toEqual({ choice, date: today });
      expect(readConsent(storage, today)).toBe(choice);
    }

    const failing = memory('set');
    expect(() => writeConsent(failing, 'accepted', today)).not.toThrow();
    expect(readConsent(failing, today)).toBe('unset');
  });
});

describe('clearConsent', () => {
  it('FR-261 clearConsent removes the stored choice', () => {
    const storage = memory();
    writeConsent(storage, 'accepted', today);
    clearConsent(storage);
    expect(readConsent(storage, today)).toBe('unset');
    expect(storage.getItem('consent')).toBeNull();
    expect(() => clearConsent(memory('remove'))).not.toThrow();
  });
});

describe('removeAnalyticsCookies', () => {
  it('FR-261, NFR-30 removeAnalyticsCookies removes _ga cookies for the host and the registrable domain', () => {
    const removed: { name: string; options: { domain?: string; path: string } }[] = [];
    removeAnalyticsCookies(
      {
        names: () => ['_ga', '_ga_ABC', 'other'],
        remove(name, options) {
          removed.push({ name, options });
        },
      },
      'example.test',
    );
    expect(removed).toEqual([
      { name: '_ga', options: { path: '/' } },
      { name: '_ga', options: { domain: 'example.test', path: '/' } },
      { name: '_ga_ABC', options: { path: '/' } },
      { name: '_ga_ABC', options: { domain: 'example.test', path: '/' } },
    ]);
  });
});
