// `tsx scripts/check-contract.ts --checkout <projects/kibotos-blog>` (SDD 4.9.11, FR-281).
// Compares env names, Secret names and key names. Values are never read into the result.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isMain } from './lib';
import { parseYamlDocuments } from './yaml';

// SDD 10.1 rows the seren-infra checkout delivers. Source constants (`NEXT_PUBLIC_GISCUS_*`)
// and `PORT` (the image ENV) are not in that checkout, so they are not in this set.
const EXPECTED_ENV = [
  'BUILD_ONLY_IF_CODE_CHANGED',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ZONE_ID',
  'CONTENT_DIR',
  'NEXT_PUBLIC_ADSENSE_CLIENT',
  'NEXT_PUBLIC_ADSENSE_SLOT_END',
  'NEXT_PUBLIC_CF_BEACON_TOKEN',
  'NEXT_PUBLIC_GA_MEASUREMENT_ID',
  'OG_CACHE_DIR',
  'SITE_URL',
  'WARM_ORIGIN',
] as const;

const EXPECTED_SECRETS = ['cloudflare-purge', 'ghcr-push'] as const;
const EXPECTED_KEYS = ['.dockerconfigjson', 'token'] as const;

export type ContractNames = { env: string[]; secrets: string[]; keys: string[] };
export type ContractReport = { missing: ContractNames; extra: ContractNames };

function yamlFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /\.ya?ml$/.test(entry.name)) found.push(full);
    }
  };
  walk(root);
  return found;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function addNames(list: unknown, into: Set<string>) {
  if (!Array.isArray(list)) return;
  for (const item of list) {
    if (item && typeof item === 'object' && typeof (item as { name?: unknown }).name === 'string') {
      into.add((item as { name: string }).name);
    }
  }
}

// Walks a manifest for env names, Secret names and key names. Scalar values are ignored.
function walk(node: unknown, env: Set<string>, secrets: Set<string>, keys: Set<string>) {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, env, secrets, keys);
    return;
  }
  if (!node || typeof node !== 'object') return;
  const record = node as Record<string, unknown>;
  addNames(record.env, env);
  const secretRef = asRecord(record.secretKeyRef);
  if (typeof secretRef.name === 'string') secrets.add(secretRef.name);
  if (typeof secretRef.key === 'string') keys.add(secretRef.key);
  const configRef = asRecord(record.configMapKeyRef);
  if (typeof configRef.key === 'string') env.add(configRef.key);
  if (typeof record.secretName === 'string') secrets.add(record.secretName);
  if (Array.isArray(record.items) && (typeof record.secretName === 'string' || record.secret)) {
    for (const item of record.items) {
      if (item && typeof item === 'object' && typeof (item as { key?: unknown }).key === 'string') {
        keys.add((item as { key: string }).key);
      }
    }
  }
  for (const value of Object.values(record)) walk(value, env, secrets, keys);
}

function collectDocument(doc: unknown, env: Set<string>, secrets: Set<string>, keys: Set<string>) {
  const record = asRecord(doc);
  if (record.kind === 'ConfigMap') {
    for (const key of Object.keys(asRecord(record.data))) env.add(key);
  }
  if (record.kind === 'Secret') {
    const name = asRecord(record.metadata).name;
    if (typeof name === 'string') secrets.add(name);
    for (const key of Object.keys(asRecord(record.data))) keys.add(key);
    for (const key of Object.keys(asRecord(record.stringData))) keys.add(key);
  }
  walk(record, env, secrets, keys);
}

/** Env names, Secret names and key names found under a `projects/kibotos-blog` checkout. */
export function collectContract(checkout: string): ContractNames {
  const env = new Set<string>();
  const secrets = new Set<string>();
  const keys = new Set<string>();
  for (const file of yamlFiles(checkout)) {
    for (const doc of parseYamlDocuments(readFileSync(file, 'utf8'))) collectDocument(doc, env, secrets, keys);
  }
  return { env: [...env].sort(), secrets: [...secrets].sort(), keys: [...keys].sort() };
}

function missing(found: string[], expected: readonly string[]): string[] {
  const have = new Set(found);
  return expected.filter((name) => !have.has(name));
}

function extra(found: string[], expected: readonly string[]): string[] {
  const want = new Set<string>(expected);
  return found.filter((name) => !want.has(name));
}

/** Names in SDD 10.1 that the checkout lacks, and names the checkout has that the table does not. */
export function compareContract(found: ContractNames): ContractReport {
  return {
    missing: {
      env: missing(found.env, EXPECTED_ENV),
      secrets: missing(found.secrets, EXPECTED_SECRETS),
      keys: missing(found.keys, EXPECTED_KEYS),
    },
    extra: {
      env: extra(found.env, EXPECTED_ENV),
      secrets: extra(found.secrets, EXPECTED_SECRETS),
      keys: extra(found.keys, EXPECTED_KEYS),
    },
  };
}

function reportLines(report: ContractReport): string[] {
  const line = (kind: string, names: string[]) => names.map((name) => `${kind}: ${name}`);
  return [
    ...line('missing env', report.missing.env),
    ...line('extra env', report.extra.env),
    ...line('missing secret', report.missing.secrets),
    ...line('extra secret', report.extra.secrets),
    ...line('missing key', report.missing.keys),
    ...line('extra key', report.extra.keys),
  ];
}

if (isMain(import.meta)) {
  const at = process.argv.indexOf('--checkout');
  const checkout = at >= 0 ? process.argv[at + 1] : undefined;
  if (!checkout) {
    console.error('check:contract: pass --checkout <seren-infra projects/kibotos-blog>');
    process.exit(1);
  }
  const lines = reportLines(compareContract(collectContract(checkout)));
  if (lines.length) {
    for (const line of lines) console.error(`check:contract: ${line}`);
    process.exit(1);
  }
  console.log('check:contract: env, Secret names and keys match SDD 10.1');
}
