import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, inject, it } from 'vitest';
import { docker } from './docker';

const image = inject('image');
// gitleaks v8.30.1, pinned by digest.
const gitleaks = 'zricethezav/gitleaks@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f';
const work = mkdtempSync(path.join(tmpdir(), 'image-layers-'));

afterAll(() => rmSync(work, { recursive: true, force: true }));

// Unpacks every blob of the saved image into its own folder (layers are tar or tar.gz, the rest is JSON
// and is skipped) and runs gitleaks over all of them with the repository rules. Exit code 1 means a finding.
const unpackAndScan = [
  'set -e',
  'mkdir -p /x /layers',
  'tar -xf /scan/image.tar -C /x',
  'n=0',
  'for blob in /x/blobs/sha256/*; do',
  '  n=$((n+1)); mkdir -p /layers/$n',
  '  tar -xf "$blob" -C /layers/$n 2>/dev/null || tar -xzf "$blob" -C /layers/$n 2>/dev/null || true',
  'done',
  'gitleaks dir /layers --config /rules/gitleaks.toml --no-banner --redact --exit-code 1',
].join('\n');

it('NFR-42 no image layer holds a secret', () => {
  docker(['save', '--output', path.join(work, 'image.tar'), image]);
  const output = docker([
    'run',
    '--rm',
    '--user',
    '0',
    '--volume',
    `${work}:/scan:ro`,
    '--volume',
    `${path.resolve('.gitleaks.toml')}:/rules/gitleaks.toml:ro`,
    '--entrypoint',
    'sh',
    gitleaks,
    '-c',
    unpackAndScan,
  ]);
  expect(output).not.toMatch(/leaks found: [1-9]/);
}, 600_000);
