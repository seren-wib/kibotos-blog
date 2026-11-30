// `npm run check:contract` (SDD 4.9.11, FR-281). SEREN_INFRA_DIR is the seren-infra checkout.
// Compares env names, Secret names and key names. Values are never read into the result.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib';
import { parseYamlDocuments } from './yaml';

const SPEC = fileURLToPath(new URL('../docs/specs/sdd/10-environment.md', import.meta.url));

// A name is delivered by the seren-infra checkout when its 설정 위치 names a manifest.
// `NEXT_PUBLIC_GISCUS_*` are source constants. `PORT` is the image ENV.
const CLUSTER_PLACE = /ConfigMap|빌드 Job manifest|CronJob|SOPS Secret/;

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

/** Env names, Secret names and key names the SDD 10.1 table gives the checkout. */
export function expectedContract(markdown: string): ContractNames {
  const start = markdown.indexOf('### 10.1');
  const end = markdown.indexOf('### 10.2');
  const section = markdown.slice(start, end < 0 ? undefined : end);
  const env = new Set<string>();
  const secrets = new Set<string>();
  const keys = new Set<string>();
  for (const line of section.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 4 || cells[0] === '이름' || cells[0].startsWith('---')) continue;
    const [nameCell, kind, where] = cells;
    if (kind.includes('시크릿')) {
      for (const match of where.matchAll(/Secret `([^`]+)`/g)) secrets.add(match[1]);
      for (const match of where.matchAll(/key `([^`]+)`/g)) keys.add(match[1]);
    }
    if (`${kind} ${where}`.includes('환경 변수로 두지 않는다')) continue;
    if (!CLUSTER_PLACE.test(where)) continue;
    // A parenthetical keeps the old name. Only the current name is the contract.
    const name = nameCell.replace(/\([^)]*\)/g, '');
    for (const match of name.matchAll(/`([^`]+)`/g)) env.add(match[1]);
  }
  return { env: [...env].sort(), secrets: [...secrets].sort(), keys: [...keys].sort() };
}

/** Names in SDD 10.1 that the checkout lacks, and names the checkout has that the table does not. */
export function compareContract(found: ContractNames, expected = expectedContract(readFileSync(SPEC, 'utf8'))): ContractReport {
  return {
    missing: {
      env: missing(found.env, expected.env),
      secrets: missing(found.secrets, expected.secrets),
      keys: missing(found.keys, expected.keys),
    },
    extra: {
      env: extra(found.env, expected.env),
      secrets: extra(found.secrets, expected.secrets),
      keys: extra(found.keys, expected.keys),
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
  const root = process.env.SEREN_INFRA_DIR;
  const checkout = at >= 0 ? process.argv[at + 1] : root ? path.join(root, 'projects', 'kibotos-blog') : undefined;
  if (!checkout) {
    console.error('check:contract: set SEREN_INFRA_DIR or pass --checkout <projects/kibotos-blog>');
    process.exit(1);
  }
  const lines = reportLines(compareContract(collectContract(checkout)));
  if (lines.length) {
    for (const line of lines) console.error(`check:contract: ${line}`);
    process.exit(1);
  }
  console.log('check:contract: env, Secret names and keys match SDD 10.1');
}
