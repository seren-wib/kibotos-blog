'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { examples, LANG_NAMES } from '../../data/playground';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { windowSpec } from '../../windows/registry';
import type { WindowState } from '../../windows/types';
import { useWindows } from '../../windows/useWindows';
import { _langAddress, langOfPath } from './address';
import { RunOutput } from './RunOutput';
import { LANGS, type PlaygroundLang } from './types';
import { useRun } from './useRun';
import './playground.css';

// CodeMirror only in the browser, and only once this window is drawn (FR-100).
const CodeEditor = dynamic(() => import('./CodeEditor').then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="playground-editor" />,
});

const sendsCode = (lang: PlaygroundLang) => lang === 'c' || lang === 'cpp';

/**
 * Playground window (SDD 4.6.4, 7.11): language row with run and reset, the Compiler Explorer notice
 * for C and C++, the editor and the result pane. Choosing a language puts its example code in the
 * editor and, when this window owns the address, replaces the address with that language's
 * (FR-97, FR-159). `lang` comes from the address page; a window opened on the desktop reads it from
 * its own path.
 */
export function PlaygroundWindow({ lang: entered, window: own }: { lang?: PlaygroundLang; window?: WindowState }) {
  const { state, dispatch } = useWindows();
  const { locale } = useShellData();
  const t = useDictionary().playground;
  const path = own?.path ?? state.windows.find((w) => w.kind === 'playground')?.path ?? null;
  const [lang, setLang] = useState<PlaygroundLang>(() => entered ?? langOfPath(path) ?? 'sql');
  const [code, setCode] = useState(() => examples[lang]);
  const { state: output, run, clear, busy } = useRun();

  const choose = (next: PlaygroundLang) => {
    if (next === lang) return;
    setLang(next);
    setCode(examples[next]);
    clear();
    const address = _langAddress(state.windows, location.pathname, locale, next);
    if (!address) return;
    dispatch({ type: 'open', id: 'playground', kind: 'playground', path: address, title: windowSpec('playground').titleKey });
    // Without Next.js's own `__NA` mark the router sees the change, so `usePathname` (and with it
    // the window manager's idea of the current address for back and forward) follows.
    const own: Record<string, unknown> = { ...(history.state ?? {}) };
    delete own.__NA;
    history.replaceState(own, '', address);
  };
  const start = () => {
    if (!busy) void run(lang, code);
  };

  return (
    <div className="playground-window" data-lang={lang}>
      <div className="playground-bar">
        <div role="group" aria-label={t.languages} className="playground-langs">
          {LANGS.map((l) => (
            <button key={l} type="button" className="playground-button" aria-pressed={l === lang} onClick={() => choose(l)}>
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
        <div className="playground-actions">
          <button type="button" className="playground-button" onClick={start} disabled={busy}>
            {t.run}
          </button>
          <button type="button" className="playground-button" onClick={() => setCode(examples[lang])}>
            {t.reset}
          </button>
        </div>
      </div>
      {sendsCode(lang) && <p className="playground-notice">{t.notice}</p>}
      <CodeEditor lang={lang} value={code} onChange={setCode} onRun={start} label={t.editor} />
      <section aria-label={t.result} className="playground-result">
        <RunOutput state={output} t={t} />
      </section>
    </div>
  );
}
