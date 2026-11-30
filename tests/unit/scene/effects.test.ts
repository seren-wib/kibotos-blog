import { describe, expect, it } from 'vitest';
import { _meteorTimes, _prng, _stars, sceneAt } from '../../../src/scene/effects';
import { celestialPosition } from '../../../src/scene/geometry';
import type { View } from '../../../src/scene/types';

const view: View = { width: 1920, height: 1080, topBar: 32 };

describe('scene effects', () => {
  it('FR-180 sceneAt is the same value for the same input', () => {
    expect(sceneAt('dark', 12_345, view, false)).toEqual(sceneAt('dark', 12_345, view, false));
    expect(_prng(7)()).toBe(_prng(7)());
  });

  it('FR-180 the glow breathes on a 4.5 second sine (canvas v49) and the disc does not move', () => {
    const a = sceneAt('light', 0, view, false);
    const b = sceneAt('light', 1_122, view, false);
    const c = sceneAt('light', 4_488, view, false);
    expect(b.glow).not.toBeCloseTo(a.glow);
    expect(c.glow).toBeCloseTo(a.glow);
    expect(b.disc).toEqual(a.disc);
    expect(a.disc).toEqual(celestialPosition(view));
  });

  it('FR-181 there are 150 stars at night in the sky band (y < 31) with 2.1 to 12.6 second periods (canvas v49)', () => {
    const stars = _stars();
    expect(stars).toHaveLength(150);
    for (const s of stars) {
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(31);
      expect(s.period).toBeGreaterThanOrEqual(2_094);
      expect(s.period).toBeLessThanOrEqual(12_566);
    }
    expect(new Set(stars.map((s) => s.period)).size).toBeGreaterThan(100);
    expect(Math.max(...stars.map((s) => s.period))).toBeGreaterThan(10_000);
    const a = sceneAt('dark', 0, view, false).stars;
    const b = sceneAt('dark', 1_000, view, false).stars;
    expect(a).toHaveLength(150);
    expect(a.map((s) => s.alpha)).not.toEqual(b.map((s) => s.alpha));
    expect(sceneAt('light', 0, view, false).stars).toEqual([]);
  });

  it('FR-182 meteors start every 4 to 10 seconds and cross left-down at 70/40 cells/s with a 7-cell tail in 0.7 s (canvas v49)', () => {
    const times = _meteorTimes(60_000);
    for (let i = 1; i < times.length; i++) {
      const gap = times[i] - times[i - 1];
      expect(gap).toBeGreaterThanOrEqual(4_000);
      expect(gap).toBeLessThanOrEqual(10_000);
    }
    // Scan 60 s every 0.1 s and count the meteors that appear.
    let seen = 0;
    let was = false;
    for (let t = 0; t <= 60_000; t += 100) {
      const now = sceneAt('dark', t, view, false).meteors.length > 0;
      if (now && !was) seen++;
      was = now;
    }
    expect(seen).toBe(times.filter((t) => t <= 60_000).length);
    expect(seen).toBeGreaterThanOrEqual(6);
    expect(seen).toBeLessThanOrEqual(15);
    const start = times[0];
    const m1 = sceneAt('dark', start + 100, view, false).meteors;
    const m2 = sceneAt('dark', start + 400, view, false).meteors;
    expect(m1).toHaveLength(1);
    expect(m2).toHaveLength(1);
    expect(m1[0].length).toBe(7);
    // Over 0.3 s: dx = -70 * 0.3 = -21, dy = +40 * 0.3 = +12.
    expect(m2[0].x - m1[0].x).toBeCloseTo(-21);
    expect(m2[0].y - m1[0].y).toBeCloseTo(12);
    expect(sceneAt('dark', start + 750, view, false).meteors).toHaveLength(0);
    expect(sceneAt('light', start + 400, view, false).meteors).toEqual([]);
  });

  it('FR-183 the barn light changes on a 5.7 second period at night (canvas v49) and is null by day', () => {
    const a = sceneAt('dark', 0, view, false).barn!;
    const b = sceneAt('dark', 1_428, view, false).barn!;
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThanOrEqual(1);
    expect(b).not.toBeCloseTo(a);
    expect(sceneAt('dark', 5_712, view, false).barn).toBeCloseTo(a);
    expect(sceneAt('light', 0, view, false).barn).toBeNull();
  });

  it('FR-189, FR-223 the rabbit shows only at night and swaps frames every 400 ms', () => {
    expect(sceneAt('dark', 0, view, false).rabbit).toBeNull();
    expect(sceneAt('light', 0, view, true).rabbit).toBeNull();
    expect(sceneAt('dark', 0, view, true).rabbit).toEqual({ frame: 0 });
    expect(sceneAt('dark', 400, view, true).rabbit).toEqual({ frame: 1 });
    expect(sceneAt('dark', 800, view, true).rabbit).toEqual({ frame: 0 });
  });
});
