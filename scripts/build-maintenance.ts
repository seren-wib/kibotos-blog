// `tsx scripts/build-maintenance.ts [outDir]` writes `rules` as `config.json` (SDD 4.12.1, 5.6.8).
import path from 'node:path';
import { rules } from '../src/maintenance/rules';
import { isMain, writeOut } from './lib';

/** Writes `outDir/config.json` from `rules`. A failed write throws (SDD 5.6.8, FR-285, FR-286). */
export async function buildMaintenance(outDir: string): Promise<void> {
  await writeOut(outDir, 'config.json', `${JSON.stringify(rules, null, 2)}\n`);
}

if (isMain(import.meta)) {
  const out = path.resolve(process.argv[2] ?? 'dist/maintenance');
  buildMaintenance(out).catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
