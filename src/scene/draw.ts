import { PICTURE_H, PICTURE_W } from './geometry';
import type { Scene } from './types';

const SUN = '#fff4b0';
const MOON = '#f2f0dc';
const STAR = '#ffffff';
const BARN_LIGHT = '#ffc760';

// Barn window and door cells in the night picture (160x90).
export const BARN_SPOTS: { x: number; y: number; w: number; h: number }[] = [
  { x: 33, y: 55, w: 2, h: 2 },
  { x: 38, y: 55, w: 2, h: 2 },
  { x: 35, y: 59, w: 3, h: 4 },
];

// Moon rabbit pounding a mortar, two hand-placed frames (FR-223, DR-13). '#' is a lit cell.
const RABBIT: [string[], string[]] = [
  ['.#.#...', '.#.#..#', '.###.#.', '####...', '.###.##', '..#..##'],
  ['.#.#...', '.#.#...', '.###.##', '####.#.', '.###.##', '..#..##'],
];

const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

/** Paints one scene value on the 160x90 canvas as it is (SDD 4.11.1). */
export function draw(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.clearRect(0, 0, PICTURE_W, PICTURE_H);
  const { x, y, r } = scene.disc;
  const night = scene.theme === 'dark';

  ctx.fillStyle = night ? MOON : SUN;
  for (let i = 3; i >= 1; i--) {
    ctx.globalAlpha = 0.08 * i;
    disc(ctx, x, y, r + ((scene.glow - r) * i) / 3);
  }
  ctx.globalAlpha = 1;
  disc(ctx, x, y, r);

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
    ctx.globalAlpha = scene.barn;
    for (const b of BARN_SPOTS) ctx.fillRect(b.x, b.y, b.w, b.h);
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
