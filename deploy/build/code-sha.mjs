#!/usr/bin/env node
// The code half of the image tag (SDD 4.9.2 step 1, SDD 11.1). A commit that only touches
// docs/, spikes/ or markdown does not change the tag, so it does not roll the site out.
import { execFileSync } from 'node:child_process';
import { isDirect } from './direct.mjs';

/** @param {string} file repo-relative path with `/` separators */
export function isCodePath(file) {
  const norm = file.replaceAll('\\', '/');
  if (norm === 'docs' || norm.startsWith('docs/')) return false;
  if (norm === 'spikes' || norm.startsWith('spikes/')) return false;
  if (norm.endsWith('.md')) return false;
  return true;
}

/**
 * Full sha of the newest commit that changed at least one code path.
 * @param {string} repo
 * @returns {string}
 */
export function codeSha(repo) {
  const log = execFileSync('git', ['-C', repo, 'log', '--format=%H'], { encoding: 'utf8' });
  for (const sha of log.split('\n')) {
    if (!sha) continue;
    const names = execFileSync('git', ['-C', repo, 'diff-tree', '--root', '--no-commit-id', '--name-only', '-r', sha], {
      encoding: 'utf8',
    });
    if (names.split('\n').some((file) => file && isCodePath(file))) return sha;
  }
  throw new Error(`no code commit in ${repo}`);
}

if (isDirect(import.meta)) {
  const repo = process.argv[2];
  if (!repo) {
    console.error('usage: code-sha.mjs <repo>');
    process.exit(2);
  }
  try {
    console.log(codeSha(repo));
  } catch (error) {
    console.error(`code-sha: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
