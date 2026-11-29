import { copyFile, mkdir, readFile, stat, utimes } from 'node:fs/promises';
import path from 'node:path';
import { ENGINES, type EngineName } from '../src/features/playground/engines';
import { isMain } from './lib';

// `npm run copy-playground`: the sql.js and Pyodide files the playground runs on, from node_modules into
// public/static/playground/<engine>-<version>/ (SDD 4.6.4). Real files, not links, so the image holds
// them; git ignores them. A file with the same size and modification time (within 1 ms) is skipped. Returns the
// number of files copied. Fails when an installed version differs from `ENGINES`, so the folder name
// the runners ask for always holds that version.
export async function copyEngines(to = path.resolve('public/static/playground'), modules = path.resolve('node_modules')) {
  let copied = 0;
  for (const name of Object.keys(ENGINES) as EngineName[]) {
    const engine = ENGINES[name];
    const pkg = path.join(modules, name);
    const installed = JSON.parse(await readFile(path.join(pkg, 'package.json'), 'utf8')).version as string;
    if (installed !== engine.version) {
      throw new Error(`copy-playground: ${name} ${installed} is installed but engines.ts says ${engine.version}`);
    }
    const dir = path.join(to, `${name}-${engine.version}`);
    await mkdir(dir, { recursive: true });
    for (const file of engine.files) {
      const source = path.join(pkg, engine.from, file);
      const target = path.join(dir, file);
      const [s, t] = await Promise.all([stat(source), stat(target).catch(() => null)]);
      if (t && t.size === s.size && Math.abs(t.mtimeMs - s.mtimeMs) < 1) continue;
      await copyFile(source, target);
      await utimes(target, s.atimeMs / 1000, s.mtimeMs / 1000);
      copied++;
    }
  }
  return copied;
}

if (isMain(import.meta)) {
  console.log(`copy-playground: ${await copyEngines()} file(s) copied`);
}
