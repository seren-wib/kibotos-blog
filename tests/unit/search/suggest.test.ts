import { describe, expect, it } from 'vitest';
import { _editDistance, suggest } from '../../../src/features/search/suggest';

describe('_editDistance', () => {
  it('FR-91 counts insertions, deletions and substitutions', () => {
    expect(_editDistance('kitten', 'sitting')).toBe(3);
    expect(_editDistance('', 'abc')).toBe(3);
    expect(_editDistance('same', 'same')).toBe(0);
  });

  it('FR-91 a swap of two letters next to each other counts as one', () => {
    expect(_editDistance('kubernetse', 'kubernetes')).toBe(1);
  });
});

describe('suggest', () => {
  const words = ['kubernetes', 'docker', 'tailscale'];

  it('FR-91 kubernetse suggests kubernetes', () => {
    expect(suggest('kubernetse', words)).toBe('kubernetes');
  });

  it('FR-91 compares in lower case', () => {
    expect(suggest('KUBERNETSE', words)).toBe('kubernetes');
  });

  it('FR-91 suggests only within distance 2 and a third of the query length', () => {
    // 1 edit, under 6 / 3.
    expect(suggest('dokcer', words)).toBe('docker');
    // 3 edits: over 2.
    expect(suggest('dok', words)).toBeNull();
    // 1 edit but over 2 / 3.
    expect(suggest('ab', ['ac'])).toBeNull();
  });

  it('FR-91 on equal distance the word that comes first wins', () => {
    expect(suggest('cat', ['bat', 'cap'])).toBe('bat');
    expect(suggest('cats', ['bats', 'caps'])).toBe('bats');
  });

  it('FR-91 does not suggest the query itself', () => {
    expect(suggest('docker', words)).toBeNull();
  });
});
