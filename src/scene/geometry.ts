import type { Theme, View } from './types';

export const PICTURE_W = 160;
export const PICTURE_H = 90;
/** `background-position` / `object-position` of both layers. */
const POS_X = 0.5;
const POS_Y = 0.3;
/** Sun and moon radius in picture cells. */
export const DISC_R = 5;

type Fit = { s: number; ox: number; oy: number };

// `cover` scale and the picture's offset in the viewport.
function fit(view: View): Fit {
  const s = Math.max(view.width / PICTURE_W, view.height / PICTURE_H);
  return { s, ox: (view.width - PICTURE_W * s) * POS_X, oy: (view.height - PICTURE_H * s) * POS_Y };
}

/** The part of the picture seen under the top bar, in picture coordinates (FR-179). */
export function visibleRect(view: View): { x: number; y: number; w: number; h: number } {
  const { s, ox, oy } = fit(view);
  const top = Math.min(view.topBar, view.height);
  return { x: -ox / s, y: (top - oy) / s, w: view.width / s, h: (view.height - top) / s };
}

/** Sun or moon centre and radius: the middle of the visible top-right quarter, pulled in by the radius (FR-179). */
export function celestialPosition(view: View): { x: number; y: number; r: number } {
  const v = visibleRect(view);
  const qx = v.x + v.w / 2;
  const qw = v.w / 2;
  const qh = v.h / 2;
  const r = Math.min(DISC_R, qw / 2, qh / 2);
  const clamp = (c: number, lo: number, hi: number) => Math.min(Math.max(c, lo + r), hi - r);
  return { x: clamp(qx + qw / 2, qx, qx + qw), y: clamp(v.y + qh / 2, v.y, v.y + qh), r };
}

/** Whether a viewport point falls on the moon. Always false by day (FR-189, FR-222). */
export function moonHit(point: { x: number; y: number }, view: View, theme: Theme): boolean {
  if (theme !== 'dark') return false;
  const { s, ox, oy } = fit(view);
  const d = celestialPosition(view);
  return Math.hypot((point.x - ox) / s - d.x, (point.y - oy) / s - d.y) <= d.r;
}
