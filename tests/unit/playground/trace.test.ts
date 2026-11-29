import { describe, expect, it } from 'vitest';
import { sortPrograms } from '../../../src/data/playground';
import { parseTrace, programFor } from '../../../src/features/playground/trace';

// STP 2, the SortVisualizer step trace (FR-67).
describe('parseTrace', () => {
  it('FR-67 replays the steps into frames ending at the sorted array', () => {
    const trace = parseTrace(['INIT 3 1 2', 'PHASE build', 'CMP 1 0', 'SWAP 0 2', 'SORTED 2', 'SWAP 0 1', 'SORTED 1', 'SORTED 0', 'DONE 1 2 3'].join('\n'));
    expect(trace.input).toEqual([3, 1, 2]);
    expect(trace.frames).toHaveLength(7);
    expect(trace.frames[0]).toMatchObject({ values: [3, 1, 2], highlight: null, phase: null });
    expect(trace.frames[1]).toMatchObject({ highlight: { kind: 'cmp', i: 1, j: 0 }, phase: 'build' });
    expect(trace.frames[2].values).toEqual([2, 1, 3]);
    expect(trace.frames.at(-1)!.values).toEqual([1, 2, 3]);
    expect(trace.frames.at(-1)!.sorted).toEqual([true, true, true]);
    expect(trace.problems).toEqual([]);
  });

  it('FR-67 reports a trace that cannot be drawn or does not end sorted', () => {
    expect(parseTrace('hello').problems).toEqual(['noInit']);
    expect(parseTrace('INIT 2 1\nSWAP 0 5').problems).toEqual(['range', 'noDone']);
    expect(parseTrace('INIT 2 1\nDONE 1 2').problems).toEqual(['mismatch']);
    expect(parseTrace('INIT 2 1\nDONE 2 1').problems).toEqual(['unsorted']);
  });

  it('FR-67 programFor puts the array into each language program', () => {
    for (const lang of ['c', 'python', 'javascript'] as const) {
      const code = programFor('heap-sort', lang, [5, 2, 9]);
      expect(code, lang).toContain('5, 2, 9');
      expect(code, lang).not.toContain('__INPUT__');
      expect(sortPrograms['heap-sort'].code[lang]).toContain('__INPUT__');
    }
  });
});
