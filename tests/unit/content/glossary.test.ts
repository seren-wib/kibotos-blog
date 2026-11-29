import { beforeEach, describe, expect, it, vi } from 'vitest';
import { brokenCopy, FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { getGlossary, termSlug } = await import('../../../src/content/glossary');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('getGlossary', () => {
  it('FR-137 getGlossary reads one term per jsonl line', async () => {
    const { terms, counts } = await getGlossary();
    expect(terms.find((t) => t.slug === 'tailscale')).toEqual({
      slug: 'tailscale',
      term: 'Tailscale',
      letter: 't',
      categories: ['network'],
      ko: 'WireGuard 기반 mesh VPN.',
      en: 'A mesh VPN built on WireGuard.',
    });
    expect(terms.map((t) => t.slug)).toEqual(['2fa', 'api', 'array', 'kubernetes', 'tailscale']);
    expect(counts).toEqual({ '0-9': 1, a: 2, k: 1, t: 1 });
    expect(termSlug('Tailscale')).toBe('tailscale');
    expect(termSlug('.NET Framework')).toBe('net-framework');

    process.env.CONTENT_DIR = brokenCopy({ 'glossary/b.jsonl': '{"term":"Bash","ko":"","en":""}\nnot json\n' });
    await expect(getGlossary()).rejects.toThrow(/glossary\/b\.jsonl:2/);
  });

  it('FR-81, DR-8 getGlossary merges terms that differ only in case', async () => {
    const { terms } = await getGlossary();
    const api = terms.filter((t) => t.slug === 'api');
    expect(api).toHaveLength(1);
    expect(api[0]).toMatchObject({ term: 'API', letter: 'a', categories: ['web', 'network'] });
    expect(api[0].ko).toBe('프로그램끼리 기능을 주고받는 약속.');
  });
});
