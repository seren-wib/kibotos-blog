import { PICTURE_H, PICTURE_W } from './geometry';
import type { Scene } from './types';

// Colors and alphas of canvas v49 (SDD 4.11.3).
const SUN = '#ffe27a';
const SUN_SHINE = '#fff1b0';
const SUN_GLOW = '#fff4be';
const MOON = '#f4edc2';
const MOON_CRATER = '#dcd2a0';
const STAR = '#ffffff';
const BARN_LIGHT = '#ffc45c';
const GLOW_ALPHA = { light: [0.18, 0.32], dark: [0.08, 0.16] } as const;
const BARN_ALPHA_MIN = 0.12;
const BARN_ALPHA_RANGE = 0.14;

// Barn window and door glows on the night picture (160x90 cells, radius in cells), from canvas v49.
export const BARN_SPOTS: { x: number; y: number; r: number }[] = [
  { x: 131, y: 48, r: 3 },
  { x: 137, y: 49, r: 2 },
  { x: 140, y: 49, r: 2 },
  { x: 130, y: 44, r: 1 },
];

// Moon rabbit pounding a mortar, two hand-placed frames (FR-223, DR-13). '#' is a lit cell.
const RABBIT: [string[], string[]] = [
  ['.#.#...', '.#.#..#', '.###.#.', '####...', '.###.##', '..#..##'],
  ['.#.#...', '.#.#...', '.###.##', '####.#.', '.###.##', '..#..##'],
];

/** A disc of whole cells, one row at a time, so it stays pixel art when scaled up. */
const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(x - hw, y + dy, hw * 2 + 1, 1);
  }
};

/** Paints one scene value on the 160x90 canvas as it is (SDD 4.11.1). */
export function draw(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.clearRect(0, 0, PICTURE_W, PICTURE_H);
  const x = Math.round(scene.disc.x);
  const y = Math.round(scene.disc.y);
  const r = Math.round(scene.disc.r);
  const night = scene.theme === 'dark';

  // Two glow rings that breathe with `glow`, then the disc on top.
  ctx.fillStyle = night ? MOON : SUN_GLOW;
  ctx.globalAlpha = GLOW_ALPHA[scene.theme][0];
  disc(ctx, x, y, Math.round(scene.glow));
  ctx.globalAlpha = GLOW_ALPHA[scene.theme][1];
  disc(ctx, x, y, Math.round(r + (scene.glow - r) / 2));
  ctx.globalAlpha = 1;
  ctx.fillStyle = night ? MOON : SUN;
  disc(ctx, x, y, r);
  if (night) {
    ctx.fillStyle = MOON_CRATER;
    disc(ctx, x - 2, y - 1, 1);
    disc(ctx, x + 2, y + 2, 1);
    ctx.fillRect(x + 1, y - 3, 1, 1);
  } else {
    ctx.fillStyle = SUN_SHINE;
    disc(ctx, x - 1, y - 1, r - 2);
  }

  ctx.fillStyle = STAR;
  for (const s of scene.stars) {
    ctx.globalAlpha = s.alpha;
    ctx.fillRect(s.x, s.y, 1, 1);
  }

  ctx.strokeStyle = STAR;
  ctx.lineWidth = 1;
  for (const m of scene.meteors) {
    ctx.globalAlpha = m.alpha;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - m.length, m.y - m.length / 2);
    ctx.stroke();
  }

  if (scene.barn !== null) {
    ctx.fillStyle = BARN_LIGHT;
    ctx.globalAlpha = BARN_ALPHA_MIN + BARN_ALPHA_RANGE * scene.barn;
    for (const b of BARN_SPOTS) disc(ctx, b.x, b.y, b.r);
  }

  if (scene.rabbit) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#8a8270';
    const rows = RABBIT[scene.rabbit.frame];
    const ox = Math.round(x - rows[0].length / 2);
    const oy = Math.round(y - rows.length / 2);
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === '#') ctx.fillRect(ox + i, oy + j, 1, 1);
      }),
    );
  }
  ctx.globalAlpha = 1;
}
