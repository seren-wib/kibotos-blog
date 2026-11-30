import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { codeSha } from '../../deploy/build/code-sha.mjs';
import { contentHash } from '../../deploy/build/content-hash.mjs';
import { fakes } from './fakes';
import { bash, bashPath, runBash, startBash, stopBash, withFakes, writeExe } from './shell';

const root = path.resolve('deploy/build');
const fetchSh = path.join(root, 'fetch.sh');
const buildSh = path.join(root, 'build.sh');
const imageSh = path.join(root, 'image.sh');
const pushSh = path.join(root, 'push.sh');
const holdSh = path.join(root, 'hold-lock.sh');
const image = 'example.invalid/kibotos-blog';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'build-steps-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function git(repo: string, args: string[]) {
  const result = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
}

async function sourceRepo(): Promise<string> {
  const repo = path.join(dir, 'source');
  await mkdir(repo);
  git(repo, ['init', '-b', 'main']);
  git(repo, ['config', 'user.email', 'test@example.com']);
  git(repo, ['config', 'user.name', 'test']);
  git(repo, ['config', 'commit.gpgsign', 'false']);
  git(repo, ['config', 'uploadpack.allowFilter', 'true']);
  await writeFile(path.join(repo, 'src.ts'), 'export {};\n');
  git(repo, ['add', 'src.ts']);
  git(repo, ['commit', '-m', 'code']);
  await writeFile(path.join(repo, 'docs-note.md'), 'doc\n');
  await mkdir(path.join(repo, 'docs'));
  await writeFile(path.join(repo, 'docs/note.md'), 'doc\n');
  git(repo, ['add', 'docs-note.md', 'docs/note.md']);
  git(repo, ['commit', '-m', 'docs']);
  return repo;
}

async function contentDir(): Promise<string> {
  const content = path.join(dir, 'content');
  await mkdir(content);
  await writeFile(path.join(content, 'a.txt'), 'hello\n');
  return content;
}

function installFakes() {
  const bin = path.join(dir, 'bin');
  for (const [name, body] of Object.entries(fakes)) writeExe(bin, name, body);
  return bin;
}

function env(extra: Record<string, string> = {}): Record<string, string> {
  const bin = path.join(dir, 'bin');
  return {
    PATH: withFakes(bin),
    BIN_LOG: bashPath(path.join(dir, 'bin.log')),
    STATE_DIR: bashPath(path.join(dir, 'state')),
    CONTENT_DIR: bashPath(path.join(dir, 'content')),
    OG_CACHE_DIR: bashPath(path.join(dir, 'og')),
    REPO_URL: bashPath(path.join(dir, 'source')),
    IMAGE: image,
    CRANE_PUSH_COUNT: bashPath(path.join(dir, 'pushes')),
    SLEEP_COUNT: bashPath(path.join(dir, 'sleeps')),
    ...extra,
  };
}

function log(): string {
  const file = path.join(dir, 'bin.log');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

async function pipeline(extra: Record<string, string> = {}) {
  const options = env(extra);
  const fetchResult = runBash(fetchSh, options);
  if (fetchResult.status !== 0) return fetchResult;
  if (existsSync(path.join(dir, 'state', 'skip'))) return fetchResult;
  const buildResult = runBash(buildSh, options);
  if (buildResult.status !== 0) return { ...buildResult, stdout: fetchResult.stdout + buildResult.stdout, stderr: fetchResult.stderr + buildResult.stderr };
  const imageResult = runBash(imageSh, options);
  const stdout = fetchResult.stdout + buildResult.stdout + imageResult.stdout;
  const stderr = fetchResult.stderr + buildResult.stderr + imageResult.stderr;
  if (imageResult.status !== 0) return { ...imageResult, stdout, stderr };
  const pushResult = runBash(pushSh, options);
  return {
    ...pushResult,
    stdout: stdout + pushResult.stdout,
    stderr: stderr + pushResult.stderr,
  };
}

describe('fetch.sh', { timeout: 20_000 }, () => {
  it('FR-273 fetch takes the code sha from the last commit outside docs, spikes and markdown', async () => {
    installFakes();
    const source = await sourceRepo();
    await contentDir();
    const result = runBash(fetchSh, env());
    expect(result.stderr, result.stdout).toBe('');
    expect(result.status).toBe(0);
    const sha = codeSha(source);
    const hash = await contentHash(path.join(dir, 'content'));
    const tag = readFileSync(path.join(dir, 'state', 'tag'), 'utf8').trim();
    expect(tag).toBe(`${sha.slice(0, 7)}-${hash}`);
    expect(readFileSync(path.join(dir, 'state', 'code-sha'), 'utf8').trim()).toBe(sha);
  });

  it('FR-273 the same code and content give the same tag and skip the build', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const first = runBash(fetchSh, env());
    expect(first.status, first.stderr).toBe(0);
    const firstTag = readFileSync(path.join(dir, 'state', 'tag'), 'utf8').trim();
    const second = runBash(fetchSh, env());
    expect(second.status, second.stderr).toBe(0);
    const tag = readFileSync(path.join(dir, 'state', 'tag'), 'utf8').trim();
    expect(tag).toBe(firstTag);
    expect(tag).toMatch(/^[0-9a-f]{7}-[0-9a-f]{7}$/);
    const skipped = runBash(fetchSh, env({ CRANE_HAVE_TAG: '1' }));
    expect(skipped.status).toBe(0);
    expect(skipped.stdout).toContain('nothing changed');
    expect(existsSync(path.join(dir, 'state', 'skip'))).toBe(true);
    const after = await pipeline({ CRANE_HAVE_TAG: '1' });
    expect(after.status).toBe(0);
    expect(log()).not.toContain('npm ');
    expect(log()).not.toContain('buildctl ');
  });

  it('FR-274 the poll Job skips when the code sha matches latest-build', async () => {
    installFakes();
    const source = await sourceRepo();
    await contentDir();
    const sha7 = codeSha(source).slice(0, 7);
    const config = path.join(dir, 'config.json');
    await writeFile(
      config,
      JSON.stringify({ config: { Labels: { 'org.kibotos.code-sha': sha7, 'org.kibotos.content-hash': 'fffffff' } } }),
    );
    const same = runBash(fetchSh, env({ BUILD_ONLY_IF_CODE_CHANGED: '1', CRANE_CONFIG: bashPath(config) }));
    expect(same.status).toBe(0);
    expect(same.stdout).toContain('nothing changed');
    expect(log()).not.toContain('npm ');

    await rm(path.join(dir, 'state'), { recursive: true, force: true });
    await writeFile(path.join(dir, 'bin.log'), '');
    const other = path.join(dir, 'other.json');
    await writeFile(
      other,
      JSON.stringify({ config: { Labels: { 'org.kibotos.code-sha': '0000000', 'org.kibotos.content-hash': 'fffffff' } } }),
    );
    const built = await pipeline({ BUILD_ONLY_IF_CODE_CHANGED: '1', CRANE_CONFIG: bashPath(other) });
    expect(built.status, built.stderr).toBe(0);
    expect(log()).toContain('npm ci');
    expect(log()).toContain('npm run build');
    expect(log()).toContain('buildctl ');
    expect(log()).toContain('type=oci');
  });

  it('FR-275 a build waits until the og-cache lock is held', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const result = runBash(
      fetchSh,
      env({
        BUILD_LOCK: 'wait',
        SLEEP_RELEASE_AT: '3',
        LOCK_ACQUIRED: bashPath(path.join(dir, 'state', 'lock-acquired')),
      }),
    );
    expect(result.status, result.stderr).toBe(0);
    const lines = log().trim().split('\n');
    const sleeps = lines.filter((line) => line === 'sleep 10');
    expect(sleeps).toEqual(['sleep 10', 'sleep 10', 'sleep 10']);
    const craneAt = lines.findIndex((line) => line.startsWith('crane digest'));
    const thirdSleep = lines.lastIndexOf('sleep 10');
    expect(craneAt).toBeGreaterThan(thirdSleep);
    expect(log()).not.toContain('kubectl');
  });

  it('FR-275 fetch blocks on the og-cache flock until the holder releases it', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const block = path.join(dir, 'block');
    await writeFile(block, 'held\n');
    const child = startBash(fetchSh, env({ FLOCK_BLOCK: bashPath(block) }));
    try {
      await waitFor(() => log().includes('flock '));
      expect(log()).not.toContain('crane ');
      await rm(block);
      await waitFor(() => child.exitCode !== null);
      expect(child.exitCode).toBe(0);
      expect(log()).toContain('crane digest');
    } finally {
      await stopBash(child);
    }
  });
});

describe('build.sh and image.sh', { timeout: 20_000 }, () => {
  it('FR-276 the image step gets the two previous images from latest-build and its prev label', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const config = path.join(dir, 'config.json');
    await writeFile(
      config,
      JSON.stringify({
        config: {
          Labels: {
            'org.kibotos.code-sha': 'aaaaaaa',
            'org.kibotos.content-hash': 'bbbbbbb',
            'org.kibotos.prev': 'ccccccc-ddddddd',
          },
        },
      }),
    );
    const layer = path.join(dir, 'layer');
    await mkdir(path.join(layer, 'app/.next/static/chunks'), { recursive: true });
    await writeFile(path.join(layer, 'app/.next/static/chunks/old.js'), 'old\n');
    await writeFile(path.join(layer, 'app/.next/static-own.txt'), 'chunks/old.js\n');
    const tar = path.join(dir, 'layer.tar');
    const packed = spawnSync(bash, ['-lc', `tar -cf '${bashPath(tar)}' -C '${bashPath(layer)}' .`], {
      encoding: 'utf8',
    });
    expect(packed.status, packed.stderr).toBe(0);

    const result = await pipeline({
      CRANE_CONFIG: bashPath(config),
      CRANE_LAYER_TAR: bashPath(tar),
    });
    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(log()).toContain(`crane export ${image}:aaaaaaa-bbbbbbb -`);
    expect(log()).toContain(`crane export ${image}:ccccccc-ddddddd -`);
    expect(log()).toContain('label:org.kibotos.prev=aaaaaaa-bbbbbbb');
    expect(log()).toContain('label:org.kibotos.code-sha=');
    expect(log()).toContain('label:org.kibotos.content-hash=');
    const copied = await readFile(path.join(dir, 'state', 'repo', '.next', 'static', 'chunks', 'old.js'), 'utf8');
    expect(copied).toBe('old\n');
    const own = await readFile(path.join(dir, 'state', 'repo', '.next', 'static-own.txt'), 'utf8');
    expect(own).toContain('chunks/a.js');
    expect(own).not.toContain('old.js');
    expect(result.stdout).toContain('posts: 2 kr, 1 en');
    expect(result.stdout).toMatch(/tag: [0-9a-f]{7}-[0-9a-f]{7}/);
    expect(result.stdout).toMatch(/elapsed: \d+s/);
  });

  it('FR-276 the first build exports no previous image', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const result = await pipeline();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('step 5: previous none');
    expect(log()).not.toContain('crane export');
    expect(log()).toContain('label:org.kibotos.prev=');
  });

  it('NFR-6 a failed build pushes nothing', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const result = await pipeline({ NPM_EXIT: '1' });
    expect(result.status).not.toBe(0);
    expect(result.stdout).toContain('content check failed: blog/kr/x.mdx');
    expect(log()).not.toContain('buildctl ');
    expect(log()).not.toContain('crane push');
  });

  it('NFR-6 a failed image build pushes neither the tag nor latest-build', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const result = await pipeline({ BUILDCTL_EXIT: '1' });
    expect(result.status).not.toBe(0);
    expect(log()).toContain('buildctl ');
    expect(log()).not.toContain('crane push');
  });

  it('NFR-42 the image script builds an oci archive and does not see the push secret', async () => {
    installFakes();
    await sourceRepo();
    await contentDir();
    const sentinel = 'not-a-token';
    const result = await pipeline({ DOCKER_CONFIG: '/tmp/push-secret', GHCR_PUSH_TOKEN: sentinel });
    expect(result.status, result.stderr).toBe(0);
    const buildctlLine = log().split('\n').find((line) => line.startsWith('buildctl '));
    expect(buildctlLine).toBeTruthy();
    expect(buildctlLine).toContain('type=oci,dest=');
    expect(buildctlLine).not.toContain('push=true');
    expect(buildctlLine).not.toContain(sentinel);
    expect(buildctlLine).not.toContain('push-secret');
    expect(result.stdout).not.toContain(sentinel);
    expect(result.stderr).not.toContain(sentinel);
    const imageSource = readFileSync(imageSh, 'utf8');
    expect(imageSource).not.toContain('ghcr-push');
    expect(imageSource).not.toContain('crane push');
    expect(imageSource).not.toContain('secretKeyRef');
    const pushSource = readFileSync(pushSh, 'utf8');
    expect(pushSource).toContain('crane push');
    expect(pushSource).not.toContain('ghcr-push');
    expect(pushSource).not.toContain(sentinel);
  });
});

describe('push.sh', { timeout: 20_000 }, () => {
  it('NFR-6 push.sh warns when the latest-build push fails after the tag push', async () => {
    installFakes();
    await mkdir(path.join(dir, 'state'), { recursive: true });
    await writeFile(path.join(dir, 'state', 'tag'), 'abcdef0-1234567\n');
    await writeFile(path.join(dir, 'state', 'image.tar'), 'oci\n');
    const failed = runBash(pushSh, env({ CRANE_PUSH_FAIL_AT: '2' }));
    expect(failed.status).toBe(0);
    expect(failed.stdout).toContain('warning: latest-build push failed');
    expect(log()).toContain(`crane push`);
    expect(log()).toContain(`${image}:abcdef0-1234567`);
    expect(log()).toContain(`${image}:latest-build`);

    await writeFile(path.join(dir, 'bin.log'), '');
    await writeFile(path.join(dir, 'pushes'), '0\n');
    const both = runBash(pushSh, env({ CRANE_PUSH_FAIL_AT: '1' }));
    expect(both.status).not.toBe(0);
    expect(both.stdout).not.toContain('warning: latest-build push failed');
    expect(log()).not.toContain(`${image}:latest-build`);
  });
});

describe('hold-lock.sh', { timeout: 20_000 }, () => {
  it('FR-275 hold-lock marks the lock only after flock returns and clears it on exit', async () => {
    installFakes();
    const block = path.join(dir, 'block');
    await writeFile(block, 'held\n');
    const state = path.join(dir, 'state');
    const acquired = path.join(state, 'lock-acquired');
    const child = startBash(
      holdSh,
      env({ FLOCK_BLOCK: bashPath(block), HOLD_LOCK_INTERVAL: '0.05' }),
    );
    try {
      await waitFor(() => log().includes('flock '));
      expect(existsSync(acquired)).toBe(false);
      await rm(block);
      await waitFor(() => existsSync(acquired));
      await writeFile(path.join(state, 'lock-release'), 'go\n');
      await waitFor(() => child.exitCode !== null);
      expect(child.exitCode).toBe(0);
      expect(existsSync(acquired)).toBe(false);
    } finally {
      await stopBash(child);
    }
  });
});

async function waitFor(ready: () => boolean) {
  for (let i = 0; i < 100; i++) {
    if (ready()) return;
    await delay(20);
  }
  throw new Error(`timed out. log:\n${log()}`);
}
