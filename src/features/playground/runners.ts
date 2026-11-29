import { engineDir } from './engines';
import type { PlaygroundLang, Runner, RunResult } from './types';

// Playground runners (SDD 4.6.4, 5.4.8). One per language, all with the same interface. SQL and
// Python run in a Web Worker on engine files from this site, HTML and JavaScript in a sandboxed
// iframe, C and C++ on Compiler Explorer (the only request that leaves the browser, NFR-12).

/** A run still going after this long is aborted (SDD 4.6.4). */
export const RUN_TIMEOUT_MS = 10_000;

/**
 * Runs `code` with a time limit. Rejects with a `TimeoutError` when the limit passes, or with the
 * reason of `signal` when the caller stops the run first.
 */
export function runWithTimeout(
  runner: Runner,
  code: string,
  options: { ms?: number; signal?: AbortSignal } = {},
): Promise<RunResult> {
  const { ms = RUN_TIMEOUT_MS, signal } = options;
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException(`The run took longer than ${ms / 1000} seconds`, 'TimeoutError')),
    ms,
  );
  const stop = () => controller.abort(signal?.reason);
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop, { once: true });
  return runner(code, controller.signal).finally(() => {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  });
}

/** The runner for `lang`. Languages with an engine fetch and start it here, once (FR-100). */
export async function getRunner(lang: PlaygroundLang): Promise<Runner> {
  switch (lang) {
    case 'sql':
    case 'python':
      await session(lang).ready;
      return (code, signal) => runInWorker(lang, code, signal);
    case 'html':
      return async (code, signal) => {
        signal.throwIfAborted();
        return { stdout: '', stderr: '', html: code };
      };
    case 'javascript':
      return runJavaScript;
    case 'c':
    case 'cpp':
      return (code, signal) => runCompiled(lang, code, signal);
  }
}

// ---------------------------------------------------------------------------------------------
// C and C++: Compiler Explorer (https://godbolt.org/api/compilers/c lists the compiler ids).

const COMPILERS = {
  c: { id: 'cg152', args: '-O2 -Wall -std=gnu17 -fdiagnostics-color=never -lm' },
  cpp: { id: 'g152', args: '-O2 -Wall -std=c++20 -fdiagnostics-color=never' },
};

type GodboltLine = { text: string };
type GodboltResult = {
  code: number;
  timedOut?: boolean;
  stdout?: GodboltLine[];
  stderr?: GodboltLine[];
  buildResult?: { code: number; stdout?: GodboltLine[]; stderr?: GodboltLine[] };
};

/** The compile and run request for Compiler Explorer. */
export function _godboltRequest(lang: 'c' | 'cpp', code: string): { url: string; init: RequestInit } {
  const compiler = COMPILERS[lang];
  return {
    url: `https://godbolt.org/api/compiler/${compiler.id}/compile`,
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        source: code,
        options: {
          userArguments: compiler.args,
          executeParameters: { stdin: '' },
          compilerOptions: { executorRequest: true },
          filters: { execute: true },
        },
        allowStoreCodeDebug: false,
      }),
    },
  };
}

const text = (lines?: GodboltLine[]) => (lines ?? []).map((l) => l.text).join('\n');
const joined = (...parts: string[]) => parts.filter(Boolean).join('\n');

async function runCompiled(lang: 'c' | 'cpp', code: string, signal: AbortSignal): Promise<RunResult> {
  const { url, init } = _godboltRequest(lang, code);
  const response = await fetch(url, { ...init, signal });
  if (!response.ok) throw new Error(`Compiler Explorer answered HTTP ${response.status}`);
  const r = (await response.json()) as GodboltResult;
  const build = joined(text(r.buildResult?.stdout), text(r.buildResult?.stderr));
  if (r.buildResult && r.buildResult.code !== 0) return { stdout: '', stderr: joined(build, 'Build failed') };
  return {
    stdout: text(r.stdout),
    stderr: joined(
      build,
      text(r.stderr),
      r.timedOut ? 'Compiler Explorer stopped the program: time limit' : '',
      r.code !== 0 ? `exit code ${r.code}` : '',
    ),
  };
}

// ---------------------------------------------------------------------------------------------
// SQL and Python: one warm worker each. A stopped run kills the worker; the next run starts a new one.

type Message = { type: 'ready' } | { type: 'failed'; text: string } | { type: 'result'; id: number; stdout: string; stderr: string; sets?: ResultSet[] };
type Session = { worker: Worker; ready: Promise<void>; seq: number };
const sessions: Partial<Record<'sql' | 'python', Session>> = {};

const absolute = (path: string) => new URL(path, location.href).href;

function sqlWorker(): string {
  const dir = absolute(engineDir('sql.js'));
  return `importScripts(${JSON.stringify(dir + 'sql-wasm.js')});
let SQL;
initSqlJs({ locateFile: (f) => ${JSON.stringify(dir)} + f }).then(
  (s) => { SQL = s; postMessage({ type: 'ready' }); },
  (e) => postMessage({ type: 'failed', text: String(e && e.message || e) }),
);
onmessage = (e) => {
  const { id, code } = e.data;
  const db = new SQL.Database();
  try {
    postMessage({ type: 'result', id, stdout: '', stderr: '', sets: db.exec(code) });
  } catch (err) {
    postMessage({ type: 'result', id, stdout: '', stderr: String(err && err.message || err) });
  } finally {
    db.close();
  }
};`;
}

function pythonWorker(): string {
  const dir = absolute(engineDir('pyodide'));
  return `import { loadPyodide } from ${JSON.stringify(dir + 'pyodide.mjs')};
const ready = loadPyodide({ indexURL: ${JSON.stringify(dir)} });
ready.then(() => postMessage({ type: 'ready' }), (e) => postMessage({ type: 'failed', text: String(e && e.message || e) }));
onmessage = async (e) => {
  const { id, code } = e.data;
  const py = await ready;
  const out = [];
  const err = [];
  py.setStdout({ batched: (t) => out.push(t) });
  py.setStderr({ batched: (t) => err.push(t) });
  const globals = py.globals.get('dict')();
  globals.set('__name__', '__main__');
  try {
    await py.runPythonAsync(code, { globals, filename: '<main>' });
  } catch (x) {
    err.push(String(x && x.message || x).trimEnd());
  } finally {
    globals.destroy();
  }
  postMessage({ type: 'result', id, stdout: out.join('\\n'), stderr: err.join('\\n') });
};`;
}

function session(lang: 'sql' | 'python'): Session {
  const existing = sessions[lang];
  if (existing) return existing;
  const source = lang === 'sql' ? sqlWorker() : pythonWorker();
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const worker = new Worker(url, lang === 'python' ? { type: 'module' } : undefined);
  const s: Session = {
    worker,
    seq: 0,
    ready: new Promise<void>((resolve, reject) => {
      const fail = (message: string) => {
        if (sessions[lang] === s) delete sessions[lang];
        worker.terminate();
        reject(new Error(message));
      };
      worker.addEventListener('message', function onReady(e: MessageEvent<Message>) {
        if (e.data.type === 'ready') resolve();
        else if (e.data.type === 'failed') fail(e.data.text);
        else return;
        worker.removeEventListener('message', onReady);
        URL.revokeObjectURL(url);
      });
      worker.addEventListener('error', (e) => {
        e.preventDefault();
        fail(e.message || `The ${lang} engine did not start`);
      });
    }),
  };
  sessions[lang] = s;
  return s;
}

async function runInWorker(lang: 'sql' | 'python', code: string, signal: AbortSignal): Promise<RunResult> {
  const s = session(lang);
  await s.ready;
  signal.throwIfAborted();
  return new Promise<RunResult>((resolve, reject) => {
    const id = ++s.seq;
    const finish = () => {
      s.worker.removeEventListener('message', onMessage);
      signal.removeEventListener('abort', onAbort);
    };
    function onMessage(e: MessageEvent<Message>) {
      if (e.data.type !== 'result' || e.data.id !== id) return;
      finish();
      const { stdout, stderr, sets } = e.data;
      resolve({ stdout: sets ? _formatSets(sets) : stdout, stderr });
    }
    function onAbort() {
      finish();
      s.worker.terminate();
      if (sessions[lang] === s) delete sessions[lang];
      reject(signal.reason);
    }
    s.worker.addEventListener('message', onMessage);
    signal.addEventListener('abort', onAbort, { once: true });
    s.worker.postMessage({ id, code });
  });
}

type ResultSet = { columns: string[]; values: unknown[][] };

/** sql.js result sets as text tables, one after another with a blank line between. */
export function _formatSets(sets: ResultSet[]): string {
  const cell = (v: unknown) => (v === null ? 'NULL' : v instanceof Uint8Array ? `<${v.length} bytes>` : String(v));
  return sets
    .map(({ columns, values }) => {
      const rows = values.map((r) => r.map(cell));
      const widths = columns.map((c, i) => Math.max(c.length, ...rows.map((r) => r[i].length)));
      const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join(' | ').trimEnd();
      return [line(columns), widths.map((w) => '-'.repeat(w)).join('-+-'), ...rows.map(line)].join('\n');
    })
    .join('\n\n');
}

// ---------------------------------------------------------------------------------------------
// JavaScript: a hidden `sandbox="allow-scripts"` iframe (an opaque origin) runs the code and posts
// its console lines back. The page CSP carries over to `srcdoc`, so the code goes in as an inline
// module script rather than through `eval`.

/** The iframe page that runs `code` and reports with `token`. */
export function _jsDocument(code: string, token: string): string {
  const prelude = `(() => {
  const token = ${JSON.stringify(token)};
  const send = (type, text) => parent.postMessage({ token, type, text }, '*');
  const show = (v) => {
    if (typeof v === 'string') return v;
    if (v instanceof Error) return v.name + ': ' + v.message;
    if (typeof v === 'function') return '[Function ' + (v.name || 'anonymous') + ']';
    if (typeof v === 'bigint') return v + 'n';
    try { const s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch { return String(v); }
  };
  const line = (args) => Array.from(args, show).join(' ');
  console.log = console.info = console.debug = (...a) => send('out', line(a));
  console.warn = console.error = (...a) => send('err', line(a));
  addEventListener('error', (e) => { send('err', e.message || 'Error'); send('done'); });
  addEventListener('unhandledrejection', (e) => { send('err', 'Uncaught (in promise) ' + show(e.reason)); send('done'); });
  window.__playgroundDone = () => send('done');
})();`;
  // `<\/script` means the same as `</script` in JavaScript, but cannot end the element.
  const body = code.replace(/<\/(script)/gi, '<\\/$1');
  return `<!doctype html><meta charset="utf-8"><script>${prelude}</script><script type="module">${body}\n;window.__playgroundDone();</script>`;
}

function runJavaScript(code: string, signal: AbortSignal): Promise<RunResult> {
  signal.throwIfAborted();
  return new Promise<RunResult>((resolve, reject) => {
    const token = Math.random().toString(36).slice(2);
    const out: string[] = [];
    const err: string[] = [];
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.display = 'none';
    const finish = () => {
      window.removeEventListener('message', onMessage);
      signal.removeEventListener('abort', onAbort);
      frame.remove();
    };
    function onMessage(e: MessageEvent) {
      const data = e.data as { token?: string; type?: string; text?: string } | null;
      if (e.source !== frame.contentWindow || data?.token !== token) return;
      if (data.type === 'out') out.push(data.text ?? '');
      else if (data.type === 'err') err.push(data.text ?? '');
      else if (data.type === 'done') {
        finish();
        resolve({ stdout: out.join('\n'), stderr: err.join('\n') });
      }
    }
    function onAbort() {
      finish();
      reject(signal.reason);
    }
    window.addEventListener('message', onMessage);
    signal.addEventListener('abort', onAbort, { once: true });
    frame.srcdoc = _jsDocument(code, token);
    document.body.append(frame);
  });
}

/** Test hook: forgets the warm workers. */
export function _resetRunners(): void {
  for (const key of Object.keys(sessions) as ('sql' | 'python')[]) {
    sessions[key]?.worker.terminate();
    delete sessions[key];
  }
}
