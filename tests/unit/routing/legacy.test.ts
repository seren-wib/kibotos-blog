import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { legacyRedirects } from '../../../src/redirects/legacy';
import { resolveRedirect } from './match';

// One sample address per old blog rule and where the old blog sent it (tests/fixtures/legacy/README.md).
const samples: { source: string; destination: string }[] = JSON.parse(
  readFileSync('tests/fixtures/legacy/redirect-samples.json', 'utf8'),
);

const PAGE = /\/page\/\d+\/$/;
const rules = legacyRedirects();

// Samples for the rules this blog adds to the old ones (FR-131, FR-165).
const added = [
  { source: '/kr/projects', destination: 'https://archive.kibotos.dev/kr/projects/' },
  { source: '/en/projects/', destination: 'https://archive.kibotos.dev/en/projects/' },
  { source: '/kr/page/2/', destination: '/kr/' },
  { source: '/en/page/3', destination: '/en/' },
  { source: '/kr/blog/dev/page/2/', destination: '/kr/blog/dev/' },
  { source: '/kr/blog/dev/git/page/2/', destination: '/kr/blog/dev/git/' },
  { source: '/en/blog/cs-fundamentals/os/page/12', destination: '/en/blog/cs-fundamentals/os/' },
  { source: '/page/2', destination: '/kr/' },
  { source: '/blog/dev/git/page/2', destination: '/kr/blog/dev/git/' },
];

describe('legacyRedirects', () => {
  it('FR-130 legacyRedirects holds the 176 old rules and none chains into another', () => {
    expect(samples).toHaveLength(176);
    let matched = 0;
    for (const sample of samples) {
      // The 20 old rules that sent visitors to a page-number address now drop the page (FR-165).
      // Where the old blog ended up after its one chain (/blog/unity-err took two steps), in one step here.
      const stripped = sample.destination.replace(PAGE, '/');
      const expected = resolveRedirect(rules, stripped) ?? stripped;
      for (const path of [sample.source, `${sample.source}/`]) {
        if (resolveRedirect(rules, path) === expected) matched++;
      }
    }
    expect(matched).toBe(176 * 2);
    for (const { source } of [...samples, ...added]) {
      const destination = resolveRedirect(rules, source)!;
      expect(destination.endsWith('/')).toBe(true);
      if (destination.startsWith('/')) {
        expect(resolveRedirect(rules, destination), `${source} -> ${destination}`).toBeNull();
        expect(resolveRedirect(rules, destination.slice(0, -1)), `${source} -> ${destination}`).toBeNull();
      }
    }
    for (const rule of rules) expect(rule.permanent).toBe(true);
  });

  it('FR-131 legacyRedirects sends projects to the archive host', () => {
    for (const sample of added.filter((s) => s.source.includes('/projects'))) {
      expect(resolveRedirect(rules, sample.source)).toBe(sample.destination);
    }
    expect(resolveRedirect(rules, '/kr/projects/x/')).toBeNull();
  });

  it('FR-165 legacyRedirects strips page numbers in one step', () => {
    for (const sample of added.filter((s) => s.source.includes('/page/'))) {
      expect(resolveRedirect(rules, sample.source), sample.source).toBe(sample.destination);
    }
    const oldPageTargets = samples.filter((s) => PAGE.test(s.destination));
    expect(oldPageTargets).toHaveLength(20);
    for (const sample of oldPageTargets) expect(resolveRedirect(rules, sample.source)).not.toMatch(/\/page\//);
    // Pages themselves are not page-number addresses.
    expect(resolveRedirect(rules, '/kr/blog/dev/git/branch-basics/')).toBeNull();
    expect(resolveRedirect(rules, '/kr/')).toBeNull();
  });
});
