'use client';
import type { Dictionary } from '../../i18n/types';
import type { RunState } from './useRun';

/** The result pane (SDD 7.11.4): output text, error text, or the HTML page in a sandboxed frame. */
export function RunOutput({ state, t }: { state: RunState; t: Dictionary['playground'] }) {
  switch (state.status) {
    case 'idle':
      return <p className="playground-status">{t.idle}</p>;
    case 'loading':
    case 'running':
      return (
        <p className="playground-status" role="status">
          {state.status === 'loading' ? t.loading : t.running}
        </p>
      );
    case 'error':
      return <pre className="playground-output playground-stderr">{state.timeout ? t.timeout : t.failed(state.message)}</pre>;
    case 'done': {
      const { stdout, stderr, html } = state.result;
      if (html !== undefined) {
        // No allow-same-origin: the page gets an opaque origin and cannot reach this site.
        return <iframe className="playground-frame" sandbox="allow-scripts" srcDoc={html} title={t.htmlResult} />;
      }
      if (!stdout && !stderr) return <p className="playground-status">{t.empty}</p>;
      return (
        <pre className="playground-output">
          {stdout}
          {stdout && stderr ? '\n' : ''}
          {stderr && <span className="playground-stderr">{stderr}</span>}
        </pre>
      );
    }
  }
}
