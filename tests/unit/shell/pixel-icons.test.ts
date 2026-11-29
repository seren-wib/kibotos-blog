import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The hand-drawn icons under public/icons (DR-13, SDD 2.1). Each is pixel art: a square viewBox, crisp edges,
// only rectangles, and colors from the design tokens (plus the glossary red of SDD 7.0).
const ICONS: Record<string, { cells: number; size: number }> = {
  'latest.svg': { cells: 32, size: 64 },
  'glossary.svg': { cells: 32, size: 64 },
  'playground.svg': { cells: 32, size: 64 },
  'profile.svg': { cells: 32, size: 64 },
  'folder.svg': { cells: 32, size: 64 },
  'folder-large.svg': { cells: 24, size: 48 },
  'file.svg': { cells: 16, size: 16 },
};

const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const palette = new Set([...tokens.matchAll(/#[0-9a-f]{6}\b/gi)].map(([hex]) => hex.toLowerCase()));
palette.add('#d9342b').add('#a3201a');

describe('public/icons', () => {
  it.each(Object.entries(ICONS))('DR-13 %s is hand-drawn pixel art', (file, { cells, size }) => {
    const svg = readFileSync(`public/icons/${file}`, 'utf8');
    expect(svg).toMatch(new RegExp(`^<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${cells} ${cells}" shape-rendering="crispEdges">`));
    const tags = new Set([...svg.matchAll(/<([a-z]+)\b/g)].map(([, tag]) => tag));
    expect([...tags].sort()).toEqual(['g', 'rect', 'svg']);
    expect(svg).not.toMatch(/href|<image|<script|style=/);
    const fills = [...svg.matchAll(/fill="([^"]+)"/g)].map(([, fill]) => fill.toLowerCase());
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) expect(palette, `${file} ${fill}`).toContain(fill);
    for (const [, x, y, w, h] of svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)">/g)) {
      expect(Number(x) + Number(w)).toBeLessThanOrEqual(cells);
      expect(Number(y) + Number(h)).toBeLessThanOrEqual(cells);
    }
    expect(svg.match(/<rect /g)?.length).toBe(svg.match(/<rect x="\d+" y="\d+" width="\d+" height="\d+"><\/rect>/g)?.length);
  });

  it('NFR-22 every icon has a row in docs/assets.md', () => {
    const assets = readFileSync('docs/assets.md', 'utf8');
    for (const file of Object.keys(ICONS)) expect(assets).toContain(`| \`public/icons/${file}\` |`);
  });
});
