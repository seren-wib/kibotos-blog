import { describe, expect, it } from 'vitest';
import { celestialPosition, moonHit, visibleRect } from '../../../src/scene/geometry';
import type { View } from '../../../src/scene/types';

const VIEWS: View[] = [
  { width: 1920, height: 1080, topBar: 32 },
  { width: 390, height: 844, topBar: 32 },
  { width: 1280, height: 600, topBar: 32 },
];

describe('scene geometry', () => {
  it('FR-179 visibleRect is the part of the 160x90 picture under the top bar', () => {
    // 1920x1080 is 16:9, so the whole picture fits; only the top bar strip is hidden.
    const r = visibleRect({ width: 1920, height: 1080, topBar: 36 });
    expect(r.x).toBeCloseTo(0);
    expect(r.w).toBeCloseTo(160);
    expect(r.y).toBeCloseTo(3);
    expect(r.h).toBeCloseTo(87);
    // A phone crops the sides around the middle (50%).
    const p = visibleRect({ width: 390, height: 844, topBar: 0 });
    expect(p.h).toBeCloseTo(90);
    expect(p.x + p.w / 2).toBeCloseTo(80);
    for (const v of VIEWS) {
      const q = visibleRect(v);
      expect(q.x).toBeGreaterThanOrEqual(-1e-9);
      expect(q.y).toBeGreaterThanOrEqual(-1e-9);
      expect(q.x + q.w).toBeLessThanOrEqual(160 + 1e-9);
      expect(q.y + q.h).toBeLessThanOrEqual(90 + 1e-9);
    }
  });

  it('FR-179 the sun and moon disc stays inside the top-right quarter of the visible part', () => {
    for (const v of VIEWS) {
      const r = visibleRect(v);
      const d = celestialPosition(v);
      expect(d.r).toBeGreaterThan(0);
      expect(d.x - d.r).toBeGreaterThanOrEqual(r.x + r.w / 2);
      expect(d.x + d.r).toBeLessThanOrEqual(r.x + r.w);
      expect(d.y - d.r).toBeGreaterThanOrEqual(r.y);
      expect(d.y + d.r).toBeLessThanOrEqual(r.y + r.h / 2);
    }
  });

  it('FR-189, FR-222 moonHit is true only inside the moon disc at night', () => {
    const v = VIEWS[0];
    const d = celestialPosition(v);
    const s = 1920 / 160;
    // 1920x1080 maps the picture 1:12 with no offset.
    const center = { x: d.x * s, y: d.y * s };
    expect(moonHit(center, v, 'dark')).toBe(true);
    expect(moonHit(center, v, 'light')).toBe(false);
    expect(moonHit({ x: 10, y: 500 }, v, 'dark')).toBe(false);
  });
});
