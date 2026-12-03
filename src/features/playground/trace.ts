import { sortPrograms, type SortLang } from '../../data/playground';

// The SortVisualizer step trace (FR-67): the program's stdout replayed into animation frames.
// The line format is in src/data/playground.ts.

export type SortAlgorithm = keyof typeof sortPrograms;

export type Highlight = { kind: 'cmp' | 'swap'; i: number; j: number } | { kind: 'sorted'; i: number } | null;

export type Frame = {
  values: number[];
  sorted: boolean[];
  highlight: Highlight;
  phase: string | null;
  /** Searches only: the candidates left, and the index once found. */
  range?: [number, number];
  found?: number;
};

/** Why a trace cannot be trusted; the embed shows each from the dictionary. */
export type TraceProblem = 'noInit' | 'range' | 'noDone' | 'mismatch' | 'unsorted' | 'wrongResult';

export type Trace = { input: number[]; output: number[] | null; target: number | null; found: number | null; frames: Frame[]; problems: TraceProblem[] };

export function parseTrace(stdout: string): Trace {
  const problems = new Set<TraceProblem>();
  let input: number[] = [];
  let output: number[] | null = null;
  const frames: Frame[] = [];
  let values: number[] = [];
  let sorted: boolean[] = [];
  let phase: string | null = null;
  let target: number | null = null;
  let found: number | null = null;
  let range: [number, number] | undefined;
  const push = (highlight: Highlight) =>
    frames.push({ values: [...values], sorted: [...sorted], highlight, phase, ...(range && { range }), ...(found !== null && found >= 0 && { found }) });
  const inRange = (k: number) => Number.isInteger(k) && k >= 0 && k < values.length;

  for (const raw of stdout.split('\n')) {
    const [cmd, ...rest] = raw.trim().split(/\s+/);
    const nums = rest.map(Number);
    if (cmd === 'INIT') {
      input = nums;
      values = [...nums];
      sorted = nums.map(() => false);
      push(null);
    } else if (cmd === 'PHASE') {
      phase = rest.join(' ');
    } else if (cmd === 'CMP' || cmd === 'SWAP') {
      const [i, j] = nums;
      if (!inRange(i) || !inRange(j)) {
        problems.add('range');
        continue;
      }
      if (cmd === 'SWAP') [values[i], values[j]] = [values[j], values[i]];
      push({ kind: cmd === 'CMP' ? 'cmp' : 'swap', i, j });
    } else if (cmd === 'SORTED') {
      const [i] = nums;
      if (!inRange(i)) {
        problems.add('range');
        continue;
      }
      sorted[i] = true;
      push({ kind: 'sorted', i });
    } else if (cmd === 'SET') {
      const [i, v] = nums;
      if (!inRange(i) || !Number.isFinite(v)) {
        problems.add('range');
        continue;
      }
      values[i] = v;
      push({ kind: 'swap', i, j: i });
    } else if (cmd === 'TARGET') {
      target = nums[0];
    } else if (cmd === 'RANGE') {
      const [low, high] = nums;
      if (!inRange(low) || !inRange(high)) {
        problems.add('range');
        continue;
      }
      range = [low, high];
    } else if (cmd === 'RESULT') {
      found = nums[0];
      push(null);
    } else if (cmd === 'DONE') {
      output = nums;
    }
  }

  if (!frames.length) problems.add('noInit');
  else if (target !== null) {
    if (found === null) problems.add('noDone');
    else if (found === -1 ? input.includes(target) : input[found] !== target) problems.add('wrongResult');
  } else if (!output) problems.add('noDone');
  else if (output.join(' ') !== values.join(' ')) problems.add('mismatch');
  else if (output.some((v, k) => k > 0 && output![k - 1] > v)) problems.add('unsorted');
  return { input, output, target, found, frames, problems: [...problems] };
}

/** The algorithm's program in `lang` with `input` as its array and, for a search, `target`. */
export function programFor(algorithm: SortAlgorithm, lang: SortLang, input: number[], target = 0): string {
  return sortPrograms[algorithm].code[lang].replace('__INPUT__', input.join(', ')).replace('__TARGET__', String(target));
}
