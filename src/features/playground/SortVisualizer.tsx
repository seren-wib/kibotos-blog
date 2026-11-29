'use client';
import { useEffect, useState } from 'react';
import { LANG_NAMES, SORT_LANGS, sortPrograms, type SortLang } from '../../data/playground';
import { useDictionary } from '../../shell/ShellProvider';
import { RunOutput } from './RunOutput';
import { parseTrace, programFor, type Frame, type SortAlgorithm, type Trace } from './trace';
import { useRun } from './useRun';
import './playground.css';

const FRAME_MS = 140;
// The server and the first browser render draw the same bars; "new array" shuffles after that.
const START = [5, 2, 8, 1, 9, 3, 7, 4, 6];
const ALIASES: Record<string, SortAlgorithm> = { heap: 'heap-sort', 'heap-sort': 'heap-sort' };

const randomArray = () => Array.from({ length: 9 }, () => 1 + Math.floor(Math.random() * 20));

function barState(frame: Frame, k: number): string {
  const h = frame.highlight;
  if (h && h.kind !== 'sorted' && (h.i === k || h.j === k)) return h.kind;
  return frame.sorted[k] ? 'sorted' : 'heap';
}

/**
 * Sort visualizer inside a post (FR-67, SDD 7.6): runs the algorithm's program in C (Compiler
 * Explorer), Python (Pyodide) or JavaScript on the same runners as the playground window, then
 * animates the printed step trace as bars. `algorithm` is `heap` or `heap-sort`.
 */
export function SortVisualizer({ algorithm = 'heap-sort' }: { algorithm?: string }) {
  const t = useDictionary().playground;
  const id = ALIASES[algorithm] ?? 'heap-sort';
  const [lang, setLang] = useState<SortLang>('c');
  const [input, setInput] = useState(START);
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
    const result = await run(lang, programFor(id, lang, input));
    if (result) setTrace(parseTrace(result.stdout));
  };
  const reset = (next: { lang?: SortLang; input?: number[] }) => {
    clear();
    setTrace(null);
    setIndex(0);
    if (next.lang) setLang(next.lang);
    if (next.input) setInput(next.input);
  };

  const phase = frame.phase === 'build' || frame.phase === 'sort' ? t.phases[frame.phase] : frame.phase;
  const failed = state.status === 'error' || (state.status === 'done' && state.result.stderr);

  return (
    <div className="sort-visualizer">
      <div className="embed-title">
        {t.sortTitle} · {sortPrograms[id].name}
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
            <button type="button" className="playground-button" disabled={busy} onClick={() => reset({ input: randomArray() })}>
              {t.shuffle}
            </button>
          </div>
        </div>
        {lang === 'c' && <p className="playground-notice">{t.notice}</p>}
        <div className="sort-bars" data-frame={index} aria-hidden="true">
          {frame.values.map((v, k) => (
            <span key={k} data-bar={barState(frame, k)} style={{ height: `${(v / max) * 100}%` }}>
              {v}
            </span>
          ))}
        </div>
        <p className="sort-caption" aria-live="polite">
          {frames.length > 0 ? `${t.step(index + 1, frames.length)}${phase ? ` · ${phase}` : ''}` : frame.values.join(' ')}
        </p>
        <ul className="sort-legend">
          {(['heap', 'compare', 'swap', 'sorted'] as const).map((k) => (
            <li key={k} data-legend={k}>
              {t.legend[k]}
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
          <pre>{programFor(id, lang, input)}</pre>
        </details>
      </div>
    </div>
  );
}
