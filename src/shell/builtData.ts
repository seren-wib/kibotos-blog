import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Locale } from '../content/types';
import type { ShellData } from './types';

/** Where `npm run generate` writes the shell data of a language, under public/ (SDD 4.2.1, 6.4). */
export const shellDataFile = (locale: Locale) => `data/${locale}/shell.json`;

const loaded = new Map<string, Promise<ShellData>>();

/**
 * The shell data of a language, read from the file the build wrote (SDD 4.2.1). The shell layout also
 * draws on a request (the 404 inside the shell, 4.1.6), and the image has no content folder (FR-272),
 * so this module never imports the content readers. `root` is public/ of the running app.
 */
export function getShellData(locale: Locale, root = path.join(process.cwd(), 'public')): Promise<ShellData> {
  const file = path.join(root, shellDataFile(locale));
  let entry = loaded.get(file);
  if (!entry) {
    entry = readFile(file, 'utf8').then(
      (raw) => JSON.parse(raw) as ShellData,
      () => {
        loaded.delete(file);
        throw new Error(`${shellDataFile(locale)} is missing under ${root}. Run \`npm run generate\` first.`);
      },
    );
    loaded.set(file, entry);
  }
  return entry;
}
