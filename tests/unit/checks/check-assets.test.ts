import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isAsset, missingAssets, trackedPublicFiles } from '../../../scripts/check-assets';

// STP 3.8. Every picture, font and cursor under public/ has a row in docs/assets.md.
const LIST = `
## Pictures

| File | Size (px) | License |
| --- | --- | --- |
| \`public/scene/day.png\` | 160×90 | MIT |

## SHA-256

| File | SHA-256 |
| --- | --- |
| \`public/scene/day.png\` | \`c4ef\` |
| \`public/scene/night.png\` | \`935e\` |

\`public/logo.png\` is named in the text only.
`;

describe('check:assets', () => {
  it('NFR-22 check:assets looks at pictures, fonts and cursors, not at license texts', () => {
    for (const file of ['public/a.png', 'public/a.JPG', 'public/cursors/a.svg', 'public/a.cur', 'public/fonts/a.woff2']) {
      expect(isAsset(file), file).toBe(true);
    }
    for (const file of ['public/fonts/OFL-galmuri11.txt', 'public/healthz.txt']) expect(isAsset(file), file).toBe(false);
  });

  it('NFR-22 check:assets reports a file without a table row of its own', () => {
    const files = ['public/scene/day.png', 'public/scene/night.png', 'public/logo.png', 'public/healthz.txt'];
    // The hash table and a mention in the text say nothing about source or license.
    expect(missingAssets(files, LIST)).toEqual(['public/scene/night.png', 'public/logo.png']);
  });

  it('NFR-22 check:assets finds no picture, font or cursor missing from the asset list', () => {
    const files = trackedPublicFiles();
    expect(files.filter(isAsset).length).toBeGreaterThan(0);
    expect(missingAssets(files, readFileSync('docs/assets.md', 'utf8'))).toEqual([]);
  });
});
