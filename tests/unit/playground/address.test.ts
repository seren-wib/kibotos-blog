import { describe, expect, it } from 'vitest';
import { _langAddress, langOfPath } from '../../../src/features/playground/address';
import type { WindowState } from '../../../src/windows/types';

// STP 2, the playground address rule (SDD 4.1.2, 4.6.4): a language change moves the address only
// when the playground window owns it.
const win = (id: string, kind: WindowState['kind'], path: string | null): WindowState => ({
  id,
  kind,
  path,
  title: '',
  status: 'ready',
  minimized: false,
  maximized: false,
  rect: { x: 0, y: 0, w: 100, h: 100 },
  restore: null,
  z: 1,
  entry: false,
  meta: null,
});

describe('playground address', () => {
  it('FR-159 a language change replaces the address when the playground window owns it', () => {
    const windows = [win('latest', 'latest', null), win('playground', 'playground', '/kr/playground/')];
    expect(_langAddress(windows, '/kr/playground/', 'kr', 'python')).toBe('/kr/playground/python/');
    const entered = [win('playground', 'playground', '/en/playground/sql/')];
    expect(_langAddress(entered, '/en/playground/sql/', 'en', 'cpp')).toBe('/en/playground/cpp/');
  });

  it('FR-159 a language change leaves the address alone when another window owns it', () => {
    const windows = [win('playground', 'playground', '/kr/playground/sql/'), win('glossary', 'glossary', '/kr/glossary/')];
    expect(_langAddress(windows, '/kr/glossary/', 'kr', 'c')).toBeNull();
    expect(_langAddress([win('latest', 'latest', null)], '/kr/', 'kr', 'c')).toBeNull();
  });

  it('FR-159 the same language gives no new address', () => {
    const windows = [win('playground', 'playground', '/kr/playground/sql/')];
    expect(_langAddress(windows, '/kr/playground/sql/', 'kr', 'sql')).toBeNull();
  });

  it('FR-159 langOfPath reads the language of a playground address', () => {
    expect(langOfPath('/kr/playground/python/')).toBe('python');
    expect(langOfPath('/en/playground/cpp/')).toBe('cpp');
    expect(langOfPath('/kr/playground/')).toBeNull();
    expect(langOfPath('/kr/playground/rust/')).toBeNull();
    expect(langOfPath(null)).toBeNull();
  });
});
