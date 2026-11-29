'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getRunner, runWithTimeout } from './runners';
import type { PlaygroundLang, RunResult } from './types';

export type RunState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'running' }
  | { status: 'done'; result: RunResult }
  | { status: 'error'; message: string; timeout: boolean };

/**
 * One run at a time through the language runners (SDD 4.6.4): `loading` while the engine comes,
 * `running` under the 10 second limit, then the result or the error as text. A new run, `clear`
 * or unmounting stops the one before.
 */
export function useRun() {
  const [state, setState] = useState<RunState>({ status: 'idle' });
  const current = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    current.current?.abort(new DOMException('Stopped', 'AbortError'));
    current.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const run = useCallback(
    async (lang: PlaygroundLang, code: string): Promise<RunResult | null> => {
      stop();
      const controller = new AbortController();
      current.current = controller;
      const live = () => current.current === controller;
      setState({ status: 'loading' });
      try {
        const runner = await getRunner(lang);
        if (!live()) return null;
        setState({ status: 'running' });
        const result = await runWithTimeout(runner, code, { signal: controller.signal });
        if (!live()) return null;
        setState({ status: 'done', result });
        return result;
      } catch (error) {
        if (!live()) return null;
        const e = error as Error;
        setState({ status: 'error', message: e?.message ?? String(error), timeout: e?.name === 'TimeoutError' });
        return null;
      } finally {
        if (live()) current.current = null;
      }
    },
    [stop],
  );

  const clear = useCallback(() => {
    stop();
    setState({ status: 'idle' });
  }, [stop]);

  return { state, run, clear, busy: state.status === 'loading' || state.status === 'running' };
}
