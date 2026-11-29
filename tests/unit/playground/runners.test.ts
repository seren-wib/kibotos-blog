import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENGINES, engineDir } from '../../../src/features/playground/engines';
import {
  _formatSets,
  _godboltRequest,
  _jsDocument,
  getRunner,
  RUN_TIMEOUT_MS,
  runWithTimeout,
} from '../../../src/features/playground/runners';
import type { Runner } from '../../../src/features/playground/types';

// STP 2, the playground runners (SDD 4.6.4, 5.4.8). Browser-only runners (workers, iframes) run in the screen layer.

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body });
const lines = (...text: string[]) => text.map((t) => ({ text: t }));

describe('Compiler Explorer runner', () => {
  it('FR-98, NFR-12 the C runner posts the code to the godbolt.org compile API and returns the program output', async () => {
    fetchMock.mockResolvedValue(reply({ code: 0, stdout: lines('sum = 24'), stderr: [], buildResult: { code: 0, stdout: [], stderr: [] } }));
    const run = await getRunner('c');
    const result = await run('int main(void) { return 0; }', new AbortController().signal);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).host).toBe('godbolt.org');
    expect(url).toMatch(/^https:\/\/godbolt\.org\/api\/compiler\/[\w.-]+\/compile$/);
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string);
    expect(body.source).toBe('int main(void) { return 0; }');
    expect(body.options.filters.execute).toBe(true);
    expect(body.options.compilerOptions.executorRequest).toBe(true);
    expect(result).toEqual({ stdout: 'sum = 24', stderr: '' });
  });

  it('FR-98 C and C++ go to different compilers', () => {
    const c = _godboltRequest('c', 'x');
    const cpp = _godboltRequest('cpp', 'x');
    expect(c.url).not.toBe(cpp.url);
    expect(JSON.parse(cpp.init.body as string).options.userArguments).toMatch(/-std=c\+\+/);
  });

  it('FR-98 a failed build returns the compiler messages as stderr', async () => {
    fetchMock.mockResolvedValue(
      reply({ code: 1, stdout: [], stderr: [], buildResult: { code: 1, stdout: [], stderr: lines("<source>:1:1: error: expected ';'") } }),
    );
    const run = await getRunner('cpp');
    const result = await run('oops', new AbortController().signal);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain("error: expected ';'");
  });

  it('FR-98 a non-zero exit code shows in stderr', async () => {
    fetchMock.mockResolvedValue(reply({ code: 3, stdout: lines('a'), stderr: lines('b'), buildResult: { code: 0, stdout: [], stderr: [] } }));
    const result = await (await getRunner('c'))('x', new AbortController().signal);
    expect(result.stdout).toBe('a');
    expect(result.stderr).toMatch(/b[\s\S]*exit code 3/);
  });

  it('FR-98 a failed Compiler Explorer response throws with its status', async () => {
    fetchMock.mockResolvedValue(reply(null, 503));
    const run = await getRunner('c');
    await expect(run('x', new AbortController().signal)).rejects.toThrow(/503/);
  });

  it('FR-98 the run passes its abort signal to the request', async () => {
    fetchMock.mockResolvedValue(reply({ code: 0, stdout: [], stderr: [] }));
    const controller = new AbortController();
    await (await getRunner('c'))('x', controller.signal);
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal).toBe(controller.signal);
  });
});

describe('runWithTimeout', () => {
  it('FR-98 a run still going after 10 seconds is aborted with a TimeoutError', async () => {
    vi.useFakeTimers();
    let seen: AbortSignal | null = null;
    const forever: Runner = (_code, signal) =>
      new Promise((_resolve, reject) => {
        seen = signal;
        signal.addEventListener('abort', () => reject(signal.reason));
      });
    const run = runWithTimeout(forever, 'while (true) {}');
    const outcome = expect(run).rejects.toMatchObject({ name: 'TimeoutError' });
    expect(RUN_TIMEOUT_MS).toBe(10_000);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(seen!.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(seen!.aborted).toBe(true);
    await outcome;
  });

  it('FR-98 the Compiler Explorer request is aborted at the time limit', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason))),
    );
    const run = runWithTimeout(await getRunner('c'), 'x');
    const outcome = expect(run).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(RUN_TIMEOUT_MS);
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal!.aborted).toBe(true);
    await outcome;
  });

  it('FR-98 a run that ends in time clears its timer', async () => {
    vi.useFakeTimers();
    const quick: Runner = async () => ({ stdout: 'ok', stderr: '' });
    await expect(runWithTimeout(quick, '')).resolves.toEqual({ stdout: 'ok', stderr: '' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('FR-98 aborting the outer signal stops the run', async () => {
    const outer = new AbortController();
    const forever: Runner = (_code, signal) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    const run = runWithTimeout(forever, '', { signal: outer.signal });
    outer.abort(new DOMException('stopped', 'AbortError'));
    await expect(run).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('in-browser runners', () => {
  it('FR-98 the HTML runner returns the code as the page to draw', async () => {
    const run = await getRunner('html');
    expect(await run('<p>hi</p>', new AbortController().signal)).toEqual({ stdout: '', stderr: '', html: '<p>hi</p>' });
  });

  it('FR-98 the JavaScript page runs the code as an inline module and reports back with its token', () => {
    const page = _jsDocument('console.log("a </script> b")', 'tok-1');
    expect(page).toContain('<script type="module">');
    expect(page).toContain('tok-1');
    // The code cannot end its own script element early.
    expect(page.match(/<\/script>/gi)).toHaveLength(2);
    expect(page).toContain('a <\\/script> b');
  });

  it('FR-98 SQL result sets are drawn as aligned text tables', () => {
    const text = _formatSets([
      { columns: ['level', 'posts'], values: [[1, 2], [3, null]] },
      { columns: ['n'], values: [[10]] },
    ]);
    expect(text).toBe(['level | posts', '------+------', '1     | 2', '3     | NULL', '', 'n', '--', '10'].join('\n'));
  });
});

describe('engine files', () => {
  it('NFR-10, FR-100 sql.js and Pyodide are served from /static/playground/<engine>-<version>/', () => {
    expect(engineDir('sql.js')).toBe(`/static/playground/sql.js-${ENGINES['sql.js'].version}/`);
    expect(engineDir('pyodide')).toBe(`/static/playground/pyodide-${ENGINES.pyodide.version}/`);
  });

  it('NFR-10 the engine versions match the installed packages', () => {
    for (const name of ['sql.js', 'pyodide'] as const) {
      const installed = JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version;
      expect(ENGINES[name].version, name).toBe(installed);
    }
  });
});
