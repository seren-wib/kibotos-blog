'use client';
import { useEffect, useState } from 'react';
import { LANG_NAMES, SORT_LANGS, sortPrograms, type SortLang } from '../../data/playground';
import { useDictionary } from '../../shell/ShellProvider';
import { RunOutput } from './RunOutput';
import { parseTrace, programFor, type Frame, type SortAlgorithm, type Trace } from './trace';
import { useRun } from './useRun';
import './playground.css';

const FRAME_MS = 140;
const ALIASES: Record<string, SortAlgorithm> = { heap: 'heap-sort' };

const random = (max: number) => 1 + Math.floor(Math.random() * max);

/** A new array and, for a search, a target that is usually in it and sometimes not. */
function randomData(id: SortAlgorithm) {
  const { ascending, kind } = sortPrograms[id];
  const input = Array.from({ length: 9 }, () => random(20));
  if (ascending) input.sort((a, b) => a - b);
  const target = kind === 'search' ? (Math.random() < 0.7 ? input[random(9) - 1] : random(20)) : 0;
  return { input, target };
}

function barState(frame: Frame, k: number, search: boolean): string {
  if (frame.found === k) return 'sorted';
  if (frame.range && (k < frame.range[0] || k > frame.range[1])) return 'out';
  const h = frame.highlight;
  if (h && h.kind !== 'sorted' && (h.i === k || h.j === k)) return h.kind;
  return frame.sorted[k] ? 'sorted' : search ? 'range' : 'heap';
}

/**
 * Sort visualizer inside a post (FR-67, SDD 7.6): runs the algorithm's program in C (Compiler
 * Explorer), Python (Pyodide) or JavaScript on the same runners as the playground window, then
 * animates the printed step trace as bars. `algorithm` is a key of `sortPrograms`, or `heap`.
 */
export function SortVisualizer({ algorithm = 'heap-sort' }: { algorithm?: string }) {
  const t = useDictionary().playground;
  const id = ALIASES[algorithm] ?? (algorithm in sortPrograms ? (algorithm as SortAlgorithm) : 'heap-sort');
  const { kind, start: initial } = sortPrograms[id];
  const search = kind === 'search';
  const [lang, setLang] = useState<SortLang>('c');
  // The server and the first browser render draw the same bars; "new array" shuffles after that.
  const [{ input, target }, setData] = useState({ input: initial.input, target: initial.target ?? 0 });
  const [trace, setTrace] = useState<Trace | null>(null);
  const [index, setIndex] = useState(0);
  const { state, run, clear, busy } = useRun();

  const frames = trace?.frames ?? [];
  const frame: Frame = frames[index] ?? { values: input, sorted: input.map(() => false), highlight: null, phase: null };
  const max = Math.max(1, ...frame.values);

  // Play the frames once a trace arrives.
  useEffect(() => {
    if (index >= frames.length - 1) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), FRAME_MS);
    return () => clearTimeout(timer);
  }, [index, frames.length]);

  const start = async () => {
    setTrace(null);
    setIndex(0);
    const result = await run(lang, programFor(id, lang, input, target));
    if (result) setTrace(parseTrace(result.stdout));
  };
  const reset = (next: { lang?: SortLang; data?: { input: number[]; target: number } }) => {
    clear();
    setTrace(null);
    setIndex(0);
    if (next.lang) setLang(next.lang);
    if (next.data) setData(next.data);
  };

  const phase = frame.phase === 'build' || frame.phase === 'sort' ? t.phases[frame.phase] : frame.phase;
  // [bar colour, label]
  const legend = search
    ? ([['range', 'range'], ['compare', 'compare'], ['sorted', 'found'], ['out', 'out']] as const)
    : id === 'heap-sort'
      ? ([['heap', 'heap'], ['compare', 'compare'], ['swap', 'swap'], ['sorted', 'sorted']] as const)
      : ([['heap', 'array'], ['compare', 'compare'], ['swap', 'shift'], ['sorted', 'sorted']] as const);
  const failed = state.status === 'error' || (state.status === 'done' && state.result.stderr);

  return (
    <div className="sort-visualizer">
      <div className="embed-title">
        {search ? t.searchTitle : t.sortTitle} · {sortPrograms[id].name}
      </div>
      <div className="embed-body">
        <div className="playground-bar">
          <div role="group" aria-label={t.languages} className="playground-langs">
            {SORT_LANGS.map((l) => (
              <button key={l} type="button" className="playground-button" aria-pressed={l === lang} onClick={() => reset({ lang: l })}>
                {LANG_NAMES[l]}
              </button>
            ))}
          </div>
          <div className="playground-actions">
            <button type="button" className="playground-button" disabled={busy} onClick={() => void start()}>
              {t.run}
            </button>
            <button type="button" className="playground-button" disabled={busy} onClick={() => reset({ data: randomData(id) })}>
              {t.shuffle}
            </button>
          </div>
        </div>
        {lang === 'c' && <p className="playground-notice">{t.notice}</p>}
        <div className="sort-bars" data-frame={index} aria-hidden="true">
          {frame.values.map((v, k) => (
            <span key={k} data-bar={barState(frame, k, search)} style={{ height: `${(v / max) * 100}%` }}>
              {v}
            </span>
          ))}
        </div>
        <p className="sort-caption" aria-live="polite">
          {search && `x = ${target} · `}
          {frames.length > 0 ? `${t.step(index + 1, frames.length)}${phase ? ` · ${phase}` : ''}` : frame.values.join(' ')}
          {trace && trace.found !== null && index === frames.length - 1 && ` · return ${trace.found}`}
        </p>
        <ul className="sort-legend">
          {legend.map(([k, label]) => (
            <li key={k} data-legend={k}>
              {t.legend[label]}
            </li>
          ))}
        </ul>
        {trace && trace.problems.length > 0 && (
          <ul className="sort-problems">
            {trace.problems.map((p) => (
              <li key={p}>{t.problems[p]}</li>
            ))}
          </ul>
        )}
        {(busy || failed) && (
          <section aria-label={t.result} className="playground-result">
            <RunOutput state={state} t={t} />
          </section>
        )}
        <details className="sort-code">
          <summary>{t.code}</summary>
          <pre>{programFor(id, lang, input, target)}</pre>
        </details>
      </div>
    </div>
  );
}
