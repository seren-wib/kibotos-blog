import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { copyEngines } from '../../../scripts/copy-playground';
import { ENGINES } from '../../../src/features/playground/engines';

// STP 2, the build step that copies the playground engines out of node_modules (SDD 4.6.4, 4.9.3).
let out: string | null = null;
afterEach(async () => {
  if (out) await rm(out, { recursive: true, force: true });
  out = null;
});

describe('copyEngines', () => {
  it('NFR-10, FR-100 copies the sql.js and Pyodide core files into versioned folders', async () => {
    out = await mkdtemp(path.join(tmpdir(), 'playground-'));
    const first = await copyEngines(out);
    expect(first).toBe(ENGINES['sql.js'].files.length + ENGINES.pyodide.files.length);
    expect((await readdir(out)).sort()).toEqual([`pyodide-${ENGINES.pyodide.version}`, `sql.js-${ENGINES['sql.js'].version}`]);
    expect((await readdir(path.join(out, `sql.js-${ENGINES['sql.js'].version}`))).sort()).toEqual(['sql-wasm.js', 'sql-wasm.wasm']);
    expect((await stat(path.join(out, `pyodide-${ENGINES.pyodide.version}`, 'pyodide.asm.wasm'))).size).toBeGreaterThan(0);
    // Core files only: no package wheels.
    expect((await readdir(path.join(out, `pyodide-${ENGINES.pyodide.version}`))).some((f) => f.endsWith('.whl'))).toBe(false);
  });

  it('NFR-10 a second run copies nothing that is already there', async () => {
    out = await mkdtemp(path.join(tmpdir(), 'playground-'));
    await copyEngines(out);
    expect(await copyEngines(out)).toBe(0);
  });
});
