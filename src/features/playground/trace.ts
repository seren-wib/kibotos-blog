import { sortPrograms, type SortLang } from '../../data/playground';

// The SortVisualizer step trace (FR-67): the program's stdout replayed into animation frames.
// The line format is in src/data/playground.ts.

export type SortAlgorithm = keyof typeof sortPrograms;

export type Highlight = { kind: 'cmp' | 'swap'; i: number; j: number } | { kind: 'sorted'; i: number } | null;

export type Frame = { values: number[]; sorted: boolean[]; highlight: Highlight; phase: string | null };

/** Why a trace cannot be trusted; the embed shows each from the dictionary. */
export type TraceProblem = 'noInit' | 'range' | 'noDone' | 'mismatch' | 'unsorted';

export type Trace = { input: number[]; output: number[] | null; frames: Frame[]; problems: TraceProblem[] };

export function parseTrace(stdout: string): Trace {
  const problems = new Set<TraceProblem>();
  let input: number[] = [];
  let output: number[] | null = null;
  const frames: Frame[] = [];
  let values: number[] = [];
  let sorted: boolean[] = [];
  let phase: string | null = null;
  const push = (highlight: Highlight) => frames.push({ values: [...values], sorted: [...sorted], highlight, phase });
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
    } else if (cmd === 'DONE') {
      output = nums;
    }
  }

  if (!frames.length) problems.add('noInit');
  else if (!output) problems.add('noDone');
  else if (output.join(' ') !== values.join(' ')) problems.add('mismatch');
  else if (output.some((v, k) => k > 0 && output![k - 1] > v)) problems.add('unsorted');
  return { input, output, frames, problems: [...problems] };
}

/** The algorithm's program in `lang` with `input` as its array. */
export function programFor(algorithm: SortAlgorithm, lang: SortLang, input: number[]): string {
  return sortPrograms[algorithm].code[lang].replace('__INPUT__', input.join(', '));
}
