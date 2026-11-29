import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  _knownLetter,
  _resetGlossary,
  findTerms,
  letterOf,
  loadLetter,
  loadNames,
  type TermName,
} from '../../../src/features/glossary/glossaryStore';

const fetchMock = vi.fn();
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

beforeEach(() => {
  _resetGlossary();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const aFile = [
  { slug: 'api', term: 'API', categories: ['web'], ko: '응용 프로그램 인터페이스', en: 'Application programming interface' },
];
const names: TermName[] = [
  ['net', '.NET', 'n'],
  ['api', 'API', 'a'],
  ['tailscale', 'Tailscale', 't'],
  ['kubernetes', 'Kubernetes', 'k'],
];

describe('loadLetter', () => {
  it('FR-76 fetches /data/glossary/<letter>.json and gives each term its letter', async () => {
    fetchMock.mockResolvedValue(ok(aFile));
    expect(await loadLetter('a')).toEqual([{ ...aFile[0], letter: 'a' }]);
    expect(fetchMock).toHaveBeenCalledWith('/data/glossary/a.json');
  });

  it('FR-76 a second call returns the copy in memory', async () => {
    fetchMock.mockResolvedValue(ok(aFile));
    await loadLetter('a');
    await loadLetter('a');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('FR-76 throws when the file does not come, and tries again on the next call', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => null });
    await expect(loadLetter('a')).rejects.toThrow();
    fetchMock.mockResolvedValueOnce(ok(aFile));
    expect(await loadLetter('a')).toHaveLength(1);
  });
});

describe('loadNames', () => {
  it('FR-79, FR-86 fetches /data/glossary/names.json once', async () => {
    fetchMock.mockResolvedValue(ok(names));
    expect(await loadNames()).toEqual(names);
    await loadNames();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/data/glossary/names.json');
  });

  it('FR-79 throws when the file does not come, and tries again on the next call', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await expect(loadNames()).rejects.toThrow();
    fetchMock.mockResolvedValueOnce(ok(names));
    expect(await loadNames()).toEqual(names);
  });
});

describe('findTerms', () => {
  it('FR-79 finds a term by its name without minding case', () => {
    expect(findTerms(names, 'tailscale')).toEqual([['tailscale', 'Tailscale', 't']]);
    expect(findTerms(names, 'TAIL')).toEqual([['tailscale', 'Tailscale', 't']]);
  });

  it('FR-86 matches any part of the name and keeps the names order', () => {
    expect(findTerms(names, 'e').map(([s]) => s)).toEqual(['net', 'tailscale', 'kubernetes']);
  });

  it('FR-79 an empty or blank query finds nothing', () => {
    expect(findTerms(names, '')).toEqual([]);
    expect(findTerms(names, '   ')).toEqual([]);
  });
});

describe('letterOf', () => {
  it('FR-80, FR-88 gives the letter section from names.json, not from the slug', () => {
    expect(letterOf(names, 'net')).toBe('n');
    expect(letterOf(names, 'tailscale')).toBe('t');
  });

  it('FR-80 an unknown slug has no section', () => {
    expect(letterOf(names, 'nope')).toBeNull();
  });
});

describe('_knownLetter', () => {
  it('FR-70, FR-80 finds the letter of a term in a letter file already loaded, without names.json', async () => {
    fetchMock.mockResolvedValue(ok(aFile));
    expect(_knownLetter('api')).toBeNull();
    await loadLetter('a');
    expect(_knownLetter('api')).toBe('a');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
