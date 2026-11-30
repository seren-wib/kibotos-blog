import { describe, expect, it } from 'vitest';
import { BARN_SPOTS, draw } from '../../../src/scene/draw';
import { DISC_R } from '../../../src/scene/geometry';
import type { Scene } from '../../../src/scene/types';

type Cell = { style: string; alpha: number; x: number; y: number; w: number; h: number };

// A 2D context that records the filled rectangles. draw() paints only with fillRect and line strokes.
function recorder() {
  const cells: Cell[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    fillRect(x: number, y: number, w: number, h: number) {
      cells.push({ style: String(ctx.fillStyle).toLowerCase(), alpha: ctx.globalAlpha, x, y, w, h });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, cells };
}

const base: Scene = {
  theme: 'light',
  disc: { x: 120, y: 20, r: DISC_R },
  glow: 10,
  stars: [],
  meteors: [],
  barn: null,
  rabbit: null,
};

describe('draw (canvas v49)', () => {
  it('FR-179, FR-180 the sun is a pixel disc of radius 5 in #ffe27a, the glow a fainter disc around it', () => {
    expect(DISC_R).toBe(5);
    const { ctx, cells } = recorder();
    draw(ctx, base);
    const sun = cells.filter((c) => c.style === '#ffe27a' && c.alpha === 1);
    expect(sun.find((c) => c.y === 20)).toMatchObject({ x: 115, w: 11, h: 1 });
    expect(sun.map((c) => c.y).sort((a, b) => a - b)).toEqual([15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
    const glow = cells.filter((c) => c.alpha < 1);
    expect(glow.find((c) => c.y === 20)?.w).toBe(21);
  });

  it('FR-180 the moon is #f4edc2 with craters', () => {
    const { ctx, cells } = recorder();
    draw(ctx, { ...base, theme: 'dark', barn: 0 });
    expect(cells.some((c) => c.style === '#f4edc2' && c.alpha === 1 && c.y === 20 && c.w === 11)).toBe(true);
    expect(cells.some((c) => c.style === '#dcd2a0')).toBe(true);
  });

  it('FR-183 the barn light sits on the barn windows and door of the night picture', () => {
    expect(BARN_SPOTS).toEqual([
      { x: 131, y: 48, r: 3 },
      { x: 137, y: 49, r: 2 },
      { x: 140, y: 49, r: 2 },
      { x: 130, y: 44, r: 1 },
    ]);
    const dim = recorder();
    draw(dim.ctx, { ...base, theme: 'dark', barn: 0 });
    const bright = recorder();
    draw(bright.ctx, { ...base, theme: 'dark', barn: 1 });
    const barn = (cells: Cell[]) => cells.filter((c) => c.style === '#ffc45c');
    expect(barn(dim.cells).length).toBeGreaterThan(0);
    expect(barn(dim.cells)[0].alpha).toBeCloseTo(0.12);
    expect(barn(bright.cells)[0].alpha).toBeCloseTo(0.26);
    for (const c of barn(dim.cells)) {
      expect(c.x).toBeGreaterThanOrEqual(125);
      expect(c.x + c.w).toBeLessThanOrEqual(143);
      expect(c.y).toBeGreaterThanOrEqual(43);
      expect(c.y).toBeLessThanOrEqual(52);
    }
    const day = recorder();
    draw(day.ctx, base);
    expect(barn(day.cells)).toEqual([]);
  });

  it('FR-182 draws a meteor with a 7-cell dashed tail trailing up-right behind the head', () => {
    const { ctx, cells } = recorder();
    draw(ctx, {
      ...base,
      theme: 'dark',
      meteors: [{ x: 80, y: 20, length: 7, alpha: 0.8 }],
    });
    const meteor = cells.filter((c) => c.style === '#ffffff' && c.w === 1 && c.h === 1);
    // Dashed tail over 7 cells (k = 0, 2, 4, 6): 4 lit 1x1 pixels with gaps, trailing to +x, -y.
    expect(meteor).toHaveLength(4);
    expect(meteor[0]).toMatchObject({ x: 80, y: 20 });
    expect(meteor.at(-1)!.x).toBeGreaterThan(80);
    expect(meteor.at(-1)!.y).toBeLessThan(20);
  });

  it('FR-223 draws distinct pounding frames for the moon rabbit and nothing when inactive', () => {
    const off = recorder();
    draw(off.ctx, { ...base, theme: 'dark', rabbit: null });
    const f0 = recorder();
    draw(f0.ctx, { ...base, theme: 'dark', rabbit: { frame: 0 } });
    const f1 = recorder();
    draw(f1.ctx, { ...base, theme: 'dark', rabbit: { frame: 1 } });
    const rabbitCells = (cells: Cell[]) =>
      cells.filter((c) => c.style === '#8a8270').map((c) => `${c.x},${c.y}`);
    expect(rabbitCells(off.cells)).toEqual([]);
    expect(rabbitCells(f0.cells).length).toBeGreaterThan(0);
    expect(rabbitCells(f1.cells).length).toBeGreaterThan(0);
    expect(rabbitCells(f0.cells)).not.toEqual(rabbitCells(f1.cells));
  });
});
