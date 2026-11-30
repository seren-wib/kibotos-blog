import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { CategoryNode, Locale } from '../content/types';

// Bump when the share card layout changes so every cached PNG regenerates (SDD 4.10.8).
export const OG_TEMPLATE_VERSION = 'v1';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export const OG_FONT_FILES = [
  'node_modules/galmuri/dist/Galmuri11.ttf',
  'node_modules/galmuri/dist/Galmuri11-Bold.ttf',
] as const;

export type OgPostInput = {
  locale: Locale;
  slug: string;
  title: string;
  categoryLabel: string;
};

let cachedRenderKey: string | null = null;

function packageVersion(pkg: string): string {
  const pkgPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'node_modules', pkg, 'package.json');
  return (JSON.parse(readFileSync(/*turbopackIgnore: true*/ pkgPath, 'utf8')) as { version: string }).version;
}

/** Deterministic cache key combining template version, font hash, and renderer versions (SDD 4.10.8, 5.6.6). */
export function ogRenderKey(): string {
  if (cachedRenderKey) return cachedRenderKey;
  const fontHash = createHash('sha256');
  for (const rel of OG_FONT_FILES) {
    const filePath = path.join(/*turbopackIgnore: true*/ process.cwd(), rel);
    fontHash.update(readFileSync(/*turbopackIgnore: true*/ filePath));
  }
  const satoriVersion = packageVersion('satori');
  const resvgVersion = packageVersion('@resvg/resvg-js');
  cachedRenderKey = `${OG_TEMPLATE_VERSION}:${fontHash.digest('hex').slice(0, 12)}:${satoriVersion}:${resvgVersion}`;
  return cachedRenderKey;
}

/** Localized "<parent> / <category>" label for a post from the locale's category tree (FR-224). */
export function categoryLabelOf(tree: CategoryNode[], parentKey: string, categoryKey: string): string {
  const parent = tree.find((n) => n.key === parentKey);
  const child = parent?.children.find((c) => c.key === categoryKey);
  return `${parent?.label ?? parentKey} / ${child?.label ?? categoryKey}`;
}

/** Deterministic share card filename `<slug>-<sha256_8>.png` (SDD 5.6.6, FR-148, FR-225). */
export function ogFileName(post: OgPostInput, renderKey: string): string {
  const hash = createHash('sha256')
    .update([renderKey, post.locale, post.categoryLabel, post.title].join('\0'))
    .digest('hex')
    .slice(0, 8);
  return `${post.slug}-${hash}.png`;
}

function breakWord(word: string, measure: (text: string) => number, maxWidth: number): string[] {
  const chars = Array.from(word);
  const chunks: string[] = [];
  let current = '';
  for (const ch of chars) {
    const next = current + ch;
    if (current && measure(next) > maxWidth) {
      chunks.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function truncateLine(text: string, measure: (text: string) => number, maxWidth: number): string {
  const ellipsis = '…';
  const chars = Array.from(text);
  let best = '';
  let current = '';
  for (const ch of chars) {
    current += ch;
    const candidate = `${current.trimEnd()}${ellipsis}`;
    if (measure(candidate) <= maxWidth) {
      best = candidate;
    } else {
      break;
    }
  }
  return best || ellipsis;
}

/** Wraps a title within `maxWidth` and truncates line `maxLines` with `…` if overflowing (SDD 5.6.6, FR-247). */
export function wrapTitle(
  title: string,
  measure: (text: string) => number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = title.trim().replace(/\s+/g, ' ');
  if (!clean || maxLines <= 0) return [];

  const allLines: string[] = [];
  let current = '';

  for (const word of clean.split(' ')) {
    if (!current) {
      if (measure(word) <= maxWidth) {
        current = word;
      } else {
        const chunks = breakWord(word, measure, maxWidth);
        allLines.push(...chunks.slice(0, -1));
        current = chunks[chunks.length - 1] ?? '';
      }
      continue;
    }

    const candidate = `${current} ${word}`;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
    } else {
      allLines.push(current);
      if (measure(word) <= maxWidth) {
        current = word;
      } else {
        const chunks = breakWord(word, measure, maxWidth);
        allLines.push(...chunks.slice(0, -1));
        current = chunks[chunks.length - 1] ?? '';
      }
    }
  }
  if (current) allLines.push(current);

  if (allLines.length <= maxLines) return allLines;

  const kept = allLines.slice(0, maxLines - 1);
  const rest = allLines.slice(maxLines - 1).join(' ');
  kept.push(truncateLine(rest, measure, maxWidth));
  return kept;
}
