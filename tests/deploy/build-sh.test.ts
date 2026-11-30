import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fakes } from './fakes';
import { bashPath, runBash, withFakes, writeExe } from './shell';

const buildSh = path.resolve('deploy/build.sh');
const tag = 'abcdef0-1234567';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'build-sh-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function install() {
  const bin = path.join(dir, 'bin');
  for (const name of ['kubectl', 'date', 'sleep']) writeExe(bin, name, fakes[name]);
  writeFileSync(path.join(dir, 'tick'), '0\n');
  return bin;
}

function env(extra: Record<string, string>): Record<string, string> {
  return {
    PATH: withFakes(path.join(dir, 'bin')),
    KUBECTL_LOG: bashPath(path.join(dir, 'kubectl.log')),
    KUBECTL_LOGS_BODY: bashPath(path.join(dir, 'job.log')),
    DATE_TICK: bashPath(path.join(dir, 'tick')),
    BIN_LOG: bashPath(path.join(dir, 'bin.log')),
    ...extra,
  };
}

function kubectlLog(): string {
  const file = path.join(dir, 'kubectl.log');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

function sleepLog(): string {
  const file = path.join(dir, 'bin.log');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

describe('deploy/build.sh', () => {
  it('FR-141 build.sh creates a Job from the blog-build CronJob and exits with its result', async () => {
    install();
    await writeFile(path.join(dir, 'job.log'), `step 6: oci\ntag: ${tag}\n`);
    const ok = runBash(
      buildSh,
      env({
        KUBECTL_COMPLETE: 'True',
        KUBECTL_HEALTH: 'Healthy',
        KUBECTL_SYNC: 'Synced',
        KUBECTL_IMAGE: `example.invalid/blog:${tag}`,
        DATE_STEP: '1',
      }),
    );
    expect(ok.status, ok.stderr + ok.stdout).toBe(0);
    const calls = kubectlLog();
    expect(calls).toContain('-n kibotos-blog-build create job --from=cronjob/blog-build blog-build-20261130120000');
    expect(calls).toContain('logs -f --all-containers job/blog-build-20261130120000');
    expect(calls).toContain('get application');
    expect(ok.stdout).toMatch(/healthy after \d+s/);
    expect(calls.indexOf('create job')).toBeLessThan(calls.indexOf('logs -f'));

    await writeFile(path.join(dir, 'kubectl.log'), '');
    await writeFile(path.join(dir, 'tick'), '0\n');
    const failed = runBash(buildSh, env({ KUBECTL_FAILED: 'True', KUBECTL_COMPLETE: '' }));
    expect(failed.status).not.toBe(0);
    expect(kubectlLog()).toContain('create job');
    expect(kubectlLog()).toContain('logs -f');
    expect(kubectlLog()).not.toContain('get application');
  });

  it('FR-141 build.sh exits non-zero when Healthy does not arrive within 15 minutes', async () => {
    install();
    await writeFile(path.join(dir, 'job.log'), `tag: ${tag}\n`);
    const result = runBash(
      buildSh,
      env({
        KUBECTL_COMPLETE: 'True',
        KUBECTL_HEALTH: 'Progressing',
        KUBECTL_SYNC: 'OutOfSync',
        KUBECTL_IMAGE: 'example.invalid/blog:old',
        DATE_STEP: '450',
      }),
    );
    expect(result.timedOut, result.stdout + result.stderr).toBe(false);
    expect(result.status).not.toBe(0);
    expect(result.stdout).toContain('application health: Progressing');
    expect(result.stdout).toContain('application sync: OutOfSync');
    expect(result.stdout).toContain('deployment image: example.invalid/blog:old');
    // 450s is inside the 15 minute limit, so the command waits once before giving up.
    expect(sleepLog()).toContain('sleep 5');
    expect(sleepLog().match(/sleep 5/g)).toHaveLength(1);
  });
});
