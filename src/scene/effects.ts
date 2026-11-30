import { celestialPosition, PICTURE_W, visibleRect } from './geometry';
import type { Scene, Theme, View } from './types';

// Periods and counts of the light effects (SDD 4.11.3). Times in ms, places in picture cells.
// Canvas v49 writes the waves as sin(t * k) with t in seconds; the period is 2π / k (k = 1.4, 1.1, 0.5 ~ 3).
export const GLOW_PERIOD = 4_488;
export const GLOW_BASE = 10;
export const GLOW_AMP = 1;
export const STAR_COUNT = 150;
export const STAR_PERIOD_MIN = 2_094;
export const STAR_PERIOD_MAX = 12_566;
/** Stars sit in the sky band (y < 31), from canvas v49. */
export const STAR_SKY_H = 31;
export const METEOR_GAP_MIN = 4_000;
export const METEOR_GAP_MAX = 10_000;
export const METEOR_DURATION = 700;
/** Meteor velocity in picture cells per second: left-down (-70, +40), from canvas v49. */
export const METEOR_VX = -70;
export const METEOR_VY = 40;
export const METEOR_LENGTH = 7;
export const BARN_PERIOD = 5_712;
export const RABBIT_FRAME = 400;

const SEED_STARS = 0x5eed01;
const SEED_METEORS = 0x5eed02;

/** Fixed-seed PRNG (mulberry32). Returns numbers in [0, 1). */
export function _prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Star = { x: number; y: number; period: number; phase: number };

let stars: Star[] | null = null;

/** Place, period and phase of the 150 stars, drawn once from the seed. */
export function _stars(): Star[] {
  if (stars) return stars;
  const r = _prng(SEED_STARS);
  stars = Array.from({ length: STAR_COUNT }, () => ({
    x: Math.floor(r() * PICTURE_W),
    y: Math.floor(r() * STAR_SKY_H),
    period: Math.round(STAR_PERIOD_MIN + r() * (STAR_PERIOD_MAX - STAR_PERIOD_MIN)),
    phase: r() * Math.PI * 2,
  }));
  return stars;
}

const meteorTimes: number[] = [];
const meteorRandom = _prng(SEED_METEORS);

/** Meteor start times up to `until`, gaps of 4 to 10 s drawn in order from the seed. */
export function _meteorTimes(until: number): number[] {
  while ((meteorTimes.at(-1) ?? 0) <= until) {
    const gap = Math.round(METEOR_GAP_MIN + meteorRandom() * (METEOR_GAP_MAX - METEOR_GAP_MIN));
    meteorTimes.push((meteorTimes.at(-1) ?? 0) + gap);
  }
  return meteorTimes.filter((t) => t <= until);
}

const wave = (t: number, period: number, phase = 0) => Math.sin((2 * Math.PI * t) / period + phase);

function meteors(t: number, view: View): Scene['meteors'] {
  const v = visibleRect(view);
  const out: Scene['meteors'] = [];
  const times = _meteorTimes(t);
  for (let i = times.length - 1; i >= 0 && t - times[i] < METEOR_DURATION; i--) {
    const elapsed = t - times[i];
    const p = elapsed / METEOR_DURATION;
    const dt = elapsed / 1_000;
    const r = _prng(SEED_METEORS + i + 1);
    const x0 = v.x + v.w * (0.4 + r() * 0.5);
    const y0 = v.y + v.h * r() * 0.15;
    out.push({ x: x0 + METEOR_VX * dt, y: y0 + METEOR_VY * dt, length: METEOR_LENGTH, alpha: 1 - p });
  }
  return out;
}

/** The backdrop at time `t` (ms). Same input, same value (SDD 4.11.3, FR-180 ~ FR-183, FR-223). */
export function sceneAt(theme: Theme, t: number, view: View, rabbit: boolean): Scene {
  const night = theme === 'dark';
  return {
    theme,
    disc: celestialPosition(view),
    glow: GLOW_BASE + GLOW_AMP * wave(t, GLOW_PERIOD),
    stars: night
      ? _stars().map((s) => ({ x: s.x, y: s.y, alpha: 0.55 + 0.45 * wave(t, s.period, s.phase) }))
      : [],
    meteors: night ? meteors(t, view) : [],
    barn: night ? 0.5 + 0.5 * wave(t, BARN_PERIOD) : null,
    rabbit: night && rabbit ? { frame: (Math.floor(t / RABBIT_FRAME) % 2) as 0 | 1 } : null,
  };
}
