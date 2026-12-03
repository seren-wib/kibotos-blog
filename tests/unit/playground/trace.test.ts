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

// The ch7 algorithms: insertion sort and the three searches.
const runJs = (code: string) => {
  const lines: string[] = [];
  new Function('console', code)({ log: (...parts: unknown[]) => lines.push(parts.join(' ')) });
  return lines.join('\n');
};

describe('ch7 algorithms', () => {
  it('FR-67 replays SET writes of a shifting sort', () => {
    const trace = parseTrace('INIT 2 1\nCMP 0 1\nSET 1 2\nSET 0 1\nDONE 1 2');
    expect(trace.frames.at(-1)!.values).toEqual([1, 2]);
    expect(trace.problems).toEqual([]);
  });

  it('FR-67 replays a search with its target, range and result', () => {
    const trace = parseTrace('INIT 1 3 6\nTARGET 6\nRANGE 0 2\nCMP 1 1\nRANGE 2 2\nCMP 2 2\nRESULT 2');
    expect(trace.target).toBe(6);
    expect(trace.frames.at(-1)).toMatchObject({ range: [2, 2], found: 2 });
    expect(trace.problems).toEqual([]);
  });

  it('FR-67 reports a wrong or missing search result', () => {
    expect(parseTrace('INIT 1 3\nTARGET 3\nRESULT -1').problems).toEqual(['wrongResult']);
    expect(parseTrace('INIT 1 3\nTARGET 3\nRESULT 0').problems).toEqual(['wrongResult']);
    expect(parseTrace('INIT 1 3\nTARGET 3\nCMP 0 0').problems).toEqual(['noDone']);
  });

  it('FR-67 insertion sort ends sorted for any input', () => {
    for (const input of [[5, 2, 4], [1, 2, 3], [9, 7, 7, 1], [-3, 0, -8]]) {
      const trace = parseTrace(runJs(programFor('insertion-sort', 'javascript', input)));
      expect(trace.problems, String(input)).toEqual([]);
      expect(trace.output).toEqual([...input].sort((a, b) => a - b));
    }
  });

  it('FR-67 each search finds the index or -1', () => {
    const input = [1, 3, 6, 8, 9];
    for (const algorithm of ['sequential-search', 'sorted-sequential-search', 'binary-search'] as const) {
      for (const target of [0, 1, 2, 8, 9, 10]) {
        const trace = parseTrace(runJs(programFor(algorithm, 'javascript', input, target)));
        expect(trace.problems, `${algorithm} ${target}`).toEqual([]);
        expect(trace.found).toBe(input.indexOf(target));
      }
    }
  });
});
