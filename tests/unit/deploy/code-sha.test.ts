import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { codeSha, isCodePath } from '../../../deploy/build/code-sha.mjs';

const repos: string[] = [];

afterEach(async () => {
  await Promise.all(repos.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function git(repo: string, args: string[]) {
  const result = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
}

async function commit(repo: string, file: string, body: string, message: string) {
  await mkdir(path.dirname(path.join(repo, file)), { recursive: true });
  await writeFile(path.join(repo, file), body);
  git(repo, ['add', file]);
  git(repo, ['commit', '-m', message]);
}

async function repo(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'code-sha-'));
  repos.push(dir);
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  return dir;
}

describe('isCodePath', () => {
  it('FR-273 isCodePath ignores docs, spikes and markdown', () => {
    expect(isCodePath('src/app.ts')).toBe(true);
    expect(isCodePath('.github/workflows/ci.yml')).toBe(true);
    expect(isCodePath('docs/specs/sdd/9-deploy.md')).toBe(false);
    expect(isCodePath('docs/plain.txt')).toBe(false);
    expect(isCodePath('spikes/window-routes/index.mjs')).toBe(false);
    expect(isCodePath('README.md')).toBe(false);
    expect(isCodePath('src/notes.md')).toBe(false);
  });
});

describe('codeSha', () => {
  it('FR-273 codeSha is the last commit that changed more than docs, spikes and markdown', async () => {
    const dir = await repo();
    await commit(dir, 'src/app.ts', 'export {};\n', 'code');
    const code = gitSha(dir);
    await commit(dir, 'docs/specs/note.md', 'doc\n', 'docs');
    await commit(dir, 'README.md', 'readme\n', 'readme');
    expect(codeSha(dir)).toBe(code);
  });

  it('FR-273 codeSha keeps a commit that changes code and a document together', async () => {
    const dir = await repo();
    await commit(dir, 'src/app.ts', 'export {};\n', 'code');
    await commit(dir, 'src/app.ts', 'export const n = 1;\n', 'both');
    await mkdir(path.join(dir, 'docs'), { recursive: true });
    await writeFile(path.join(dir, 'docs/note.md'), 'doc\n');
    git(dir, ['add', 'docs/note.md']);
    git(dir, ['commit', '--amend', '--no-edit']);
    expect(codeSha(dir)).toBe(gitSha(dir));
  });
});

function gitSha(repoDir: string): string {
  const result = spawnSync('git', ['-C', repoDir, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}
