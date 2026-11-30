import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adConfig } from '../../../src/features/post/ads';

afterEach(() => vi.unstubAllEnvs());

const AUTO_ADS = ['enable_page_level_ads', 'data-overlays', 'data-ad-frequency-hint'];

const srcFiles = (dir: string): string[] => {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...srcFiles(path));
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
};

describe('adConfig', () => {
  it('FR-229 adConfig returns nothing without publisher and slot ids', () => {
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '');
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', '');
    expect(adConfig()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', 'ca-pub-0000000000000000');
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', '');
    expect(adConfig()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '');
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', '0000000000');
    expect(adConfig()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '   ');
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', '   ');
    expect(adConfig()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', 'ca-pub-0000000000000000');
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', '0000000000');
    expect(adConfig()).toEqual({ client: 'ca-pub-0000000000000000', slot: '0000000000' });
  });

  it('FR-190 the source does not enable auto ads', () => {
    const hits: string[] = [];
    for (const file of srcFiles('src')) {
      const text = readFileSync(file, 'utf8');
      for (const word of AUTO_ADS) if (text.includes(word)) hits.push(`${file} ${word}`);
    }
    expect(hits).toEqual([]);
  });

  it('FR-231 an unfilled ad slot collapses with its label', () => {
    const css = readFileSync('src/features/post/post.css', 'utf8');
    expect(css).toMatch(/\.ad:has\(ins\[data-ad-status="unfilled"\]\)\s*\{[^}]*display:\s*none/);
  });
});
