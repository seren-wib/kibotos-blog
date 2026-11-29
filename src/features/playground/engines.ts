// Playground engine files (SDD 4.6.4, 4.9.3). The build copies them out of node_modules into
// public/static/playground/<engine>-<version>/ (scripts/copy-playground.ts), so they come from this
// site, not a CDN (NFR-10), and a new version gets a new folder under the immutable cache rule.
// `version` must match the installed package; the copy step and a unit test check it.

export const ENGINE_ROOT = '/static/playground/';

export const ENGINES = {
  'sql.js': { version: '1.16.0', from: 'dist', files: ['sql-wasm.js', 'sql-wasm.wasm'] },
  // Core files only: no package set. Code that imports a package outside the standard library fails.
  pyodide: {
    version: '314.0.7',
    from: '',
    files: ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'],
  },
} as const;

export type EngineName = keyof typeof ENGINES;

/** Site path of an engine's folder, ending in `/`. */
export const engineDir = (name: EngineName) => `${ENGINE_ROOT}${name}-${ENGINES[name].version}/`;
