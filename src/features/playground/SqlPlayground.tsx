'use client';
import { useState } from 'react';
import { examples } from '../../data/playground';
import { useDictionary } from '../../shell/ShellProvider';
import { RunOutput } from './RunOutput';
import { useRun } from './useRun';
import './playground.css';

/**
 * SQL practice box inside a post (FR-67, SDD 7.6): SQL in a plain text box, run on the same sql.js
 * runner as the playground window. The engine comes on the first run, not with the post (FR-100).
 * The old blog passed `lang`; the locale now comes from the shell, so the prop is ignored.
 */
export function SqlPlayground() {
  const t = useDictionary().playground;
  const [code, setCode] = useState(examples.sql);
  const { state, run, busy } = useRun();

  return (
    <div className="sql-playground">
      <div className="embed-title">{t.sqlTitle}</div>
      <div className="embed-body">
        <textarea
          className="playground-textarea"
          aria-label={t.editor}
          spellCheck={false}
          rows={Math.min(14, code.split('\n').length + 1)}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <div className="playground-actions">
          <button type="button" className="playground-button" disabled={busy} onClick={() => void run('sql', code)}>
            {t.run}
          </button>
          <button type="button" className="playground-button" onClick={() => setCode(examples.sql)}>
            {t.reset}
          </button>
        </div>
        <section aria-label={t.result} className="playground-result">
          <RunOutput state={state} t={t} />
        </section>
      </div>
    </div>
  );
}
