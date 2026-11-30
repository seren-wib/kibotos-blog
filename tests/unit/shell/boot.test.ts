import { describe, expect, it, vi } from 'vitest';
import { bootInitScript } from '../../../src/shell/boot';

function runBootScript({
  seen = false,
  reducedMotion = false,
  storageThrows = false,
}: {
  seen?: boolean;
  reducedMotion?: boolean;
  storageThrows?: boolean;
} = {}) {
  const store = new Map<string, string>(seen ? [['boot-seen', '1']] : []);
  const dataset: Record<string, string> = {};
  const listeners = new Map<string, Set<() => void>>();

  const sessionStorage = {
    getItem: (k: string) => {
      if (storageThrows) throw new Error('denied');
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (storageThrows) throw new Error('denied');
      store.set(k, v);
    },
  };

  const matchMedia = () => ({ matches: reducedMotion });
  const addEventListener = (type: string, fn: () => void) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const removeEventListener = (type: string, fn: () => void) => {
    listeners.get(type)?.delete(fn);
  };
  const document = { documentElement: { dataset } };

  const fn = new Function(
    'sessionStorage',
    'matchMedia',
    'document',
    'addEventListener',
    'removeEventListener',
    bootInitScript(),
  );
  fn(sessionStorage, matchMedia, document, addEventListener, removeEventListener);

  return {
    dataset,
    store,
    triggerPointerDown: () => {
      for (const cb of [...(listeners.get('pointerdown') ?? [])]) cb();
    },
  };
}

describe('bootInitScript', () => {
  it('FR-144, FR-207, FR-208 sets data-boot and boot-seen on first visit and clears on pointerdown', () => {
    vi.useFakeTimers();
    try {
      const env = runBootScript();
      expect('boot' in env.dataset).toBe(true);
      expect(env.store.get('boot-seen')).toBe('1');
      env.triggerPointerDown();
      expect('boot' in env.dataset).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('FR-209 clears data-boot automatically after 1500 ms', () => {
    vi.useFakeTimers();
    try {
      const env = runBootScript();
      vi.advanceTimersByTime(1400);
      expect('boot' in env.dataset).toBe(true);
      vi.advanceTimersByTime(200);
      expect('boot' in env.dataset).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('FR-208, FR-210 does not set data-boot when already seen, reduced motion is on, or storage throws', () => {
    expect('boot' in runBootScript({ seen: true }).dataset).toBe(false);
    expect('boot' in runBootScript({ reducedMotion: true }).dataset).toBe(false);
    expect('boot' in runBootScript({ storageThrows: true }).dataset).toBe(false);
  });
});
