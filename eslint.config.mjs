import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', 'node_modules/**', 'spikes/**', 'docs/**', 'next-env.d.ts', 'test-results/**', 'playwright-report/**',
    // Playground engines the build copies from node_modules (scripts/copy-playground.ts).
    'public/static/playground/**']),
]);
