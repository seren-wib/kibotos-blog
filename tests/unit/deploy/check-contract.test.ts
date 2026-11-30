import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { collectContract, compareContract, type ContractReport } from '../../../scripts/check-contract';

const FIXTURE = path.resolve('tests/fixtures/contract/checkout');
const SECRET_VALUE = 'fixture-purge-token';
const NONE = { env: [], secrets: [], keys: [] };

async function copyCheckout(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'contract-'));
  await cp(FIXTURE, dir, { recursive: true });
  return dir;
}

async function replaceAll(dir: string, from: string, to: string): Promise<void> {
  const files = await readdir(path.join(dir, 'manifests'));
  for (const file of files) {
    const full = path.join(dir, 'manifests', file);
    const text = await readFile(full, 'utf8');
    if (!text.includes(from)) continue;
    await writeFile(full, text.replaceAll(from, to));
  }
}

function flat(report: ContractReport): string[] {
  return [...report.missing.env, ...report.missing.secrets, ...report.missing.keys, ...report.extra.env, ...report.extra.secrets, ...report.extra.keys];
}

describe('check-contract', () => {
  let dir: string | undefined;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it('FR-281 compareContract reports missing and extra env and Secret names', async () => {
    dir = await copyCheckout();
    const match = compareContract(collectContract(dir));
    expect(match).toEqual({ missing: NONE, extra: NONE });
    expect(JSON.stringify(match)).not.toContain(SECRET_VALUE);

    await replaceAll(dir, '  WARM_ORIGIN: https://warm.example\n', '');
    const droppedEnv = compareContract(collectContract(dir));
    expect(droppedEnv.missing.env).toEqual(['WARM_ORIGIN']);
    expect(droppedEnv.extra).toEqual(NONE);
    expect(droppedEnv.missing.secrets).toEqual([]);
    expect(droppedEnv.missing.keys).toEqual([]);

    await replaceAll(dir, '  CLOUDFLARE_ZONE_ID: fixture-zone\n', '  CLOUDFLARE_ZONE_ID: fixture-zone\n  NOT_IN_THE_TABLE: "1"\n');
    const extraEnv = compareContract(collectContract(dir));
    expect(extraEnv.extra.env).toEqual(['NOT_IN_THE_TABLE']);
    expect(extraEnv.missing.env).toEqual(['WARM_ORIGIN']);

    await rm(dir, { recursive: true, force: true });
    dir = await copyCheckout();
    await replaceAll(dir, 'cloudflare-purge', 'not-a-contract-secret');
    const secret = compareContract(collectContract(dir));
    expect(secret.missing.secrets).toEqual(['cloudflare-purge']);
    expect(secret.extra.secrets).toEqual(['not-a-contract-secret']);
    expect(secret.missing.env).toEqual([]);
    expect(secret.extra.env).toEqual([]);
    expect(secret.missing.keys).toEqual([]);
    expect(secret.extra.keys).toEqual([]);
    expect(JSON.stringify(secret)).not.toContain(SECRET_VALUE);

    await replaceAll(dir, 'token', 'other-key');
    const key = compareContract(collectContract(dir));
    expect(key.missing.keys).toEqual(['token']);
    expect(key.extra.keys).toEqual(['other-key']);
    expect(flat(key).join(' ')).not.toContain(SECRET_VALUE);
  });
});
