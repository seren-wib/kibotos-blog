import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Runs an npm script as a child process, the way the build runs it (STP 3, "깨진 콘텐츠").
// CONTENT_DIR comes only from `contentDir`; undefined removes it from the environment.
export function npmRun(script: string, contentDir: string | undefined, args: string[] = []) {
  const env = { ...process.env };
  delete env.CONTENT_DIR;
  if (contentDir) env.CONTENT_DIR = contentDir;
  const result = spawnSync('npm', ['run', '--silent', script, ...(args.length ? ['--', ...args] : [])], {
    env,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  return { code: result.status, output: `${result.stdout}${result.stderr}` };
}

export const tempDir = () => mkdtempSync(path.join(tmpdir(), 'kibotos-out-'));
