// True when node was started with this file. realpath folds Git Bash's 8.3 paths.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** @param {ImportMeta} meta */
export function isDirect(meta) {
  const entry = process.argv[1];
  if (!entry) return false;
  const norm = (file) => (process.platform === 'win32' ? file.toLowerCase() : file);
  try {
    return norm(realpathSync(entry)) === norm(realpathSync(fileURLToPath(meta.url)));
  } catch {
    return false;
  }
}
