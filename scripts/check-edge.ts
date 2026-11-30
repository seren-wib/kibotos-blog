// `tsx scripts/check-edge.ts` (SDD 4.9.3, FR-287). Compares `deploy/cloudflare.yaml` with
// Cloudflare API responses. Tests pass a fixture. A live call happens only when this file is
// the program and both CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID are set.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { isMain } from './lib';
import { parseYaml } from './yaml';

export type ApiRule = {
  expression: string;
  action: string;
  action_parameters: unknown;
};

export type EdgeApi = {
  cache: { result: { rules: ApiRule[] } };
  redirects: { result: { rules: ApiRule[] } };
  zoneSettings?: { result: { id: string; value: string | number }[] };
  botManagement?: { result: { fight_mode?: boolean; is_robots_txt_managed?: boolean; ai_bots_protection?: string } };
};

export type EdgeDiff = {
  expression: string;
  kind: 'missing' | 'extra' | 'value';
  field?: string;
  expected?: unknown;
  actual?: unknown;
};

type EdgeList = {
  hostname: string;
  cacheRules: ApiRule[];
  redirectRules: ApiRule[];
  zone: Record<string, string | number>;
};

const ZONE_SETTINGS = ['always_use_https', 'browser_cache_ttl', 'email_obfuscation', 'rocket_loader', 'automatic_https_rewrites'] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function asRules(value: unknown): ApiRule[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const rule = asRecord(item);
    return {
      expression: String(rule.expression ?? ''),
      action: String(rule.action ?? ''),
      action_parameters: rule.action_parameters ?? {},
    };
  });
}

/** Reads the edge list. The file names no account, zone or test hostname (SDD 2). */
export function loadEdgeList(file: string): EdgeList {
  const doc = asRecord(parseYaml(readFileSync(file, 'utf8')));
  const zone = asRecord(doc.zone);
  const values: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(zone)) {
    if (typeof value === 'string' || typeof value === 'number') values[key] = value;
  }
  return {
    hostname: String(doc.hostname ?? ''),
    cacheRules: asRules(doc.cacheRules),
    redirectRules: asRules(doc.redirectRules),
    zone: values,
  };
}

function hostOf(expression: string): string | undefined {
  return /http\.host eq "([^"]+)"/.exec(expression)?.[1];
}

function rewrite(value: unknown, from: string, to: string): unknown {
  if (from === to) return value;
  if (typeof value === 'string') return value.replaceAll(from, to);
  if (Array.isArray(value)) return value.map((item) => rewrite(item, from, to));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, rewrite(item, from, to)]));
  }
  return value;
}

function isPlain(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function diffValue(expected: unknown, actual: unknown, field: string, expression: string, out: EdgeDiff[]) {
  if (isPlain(expected) && isPlain(actual)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort();
    for (const key of keys) {
      const child = `${field}.${key}`;
      if (!(key in expected)) out.push({ expression, kind: 'extra', field: child, actual: actual[key] });
      else if (!(key in actual)) out.push({ expression, kind: 'missing', field: child, expected: expected[key] });
      else diffValue(expected[key], actual[key], child, expression, out);
    }
    return;
  }
  if (!Object.is(expected, actual)) out.push({ expression, kind: 'value', field, expected, actual });
}

function comparePhase(expected: ApiRule[], actual: ApiRule[]): EdgeDiff[] {
  const diffs: EdgeDiff[] = [];
  const count = Math.max(expected.length, actual.length);
  for (let index = 0; index < count; index++) {
    const want = expected[index];
    const have = actual[index];
    if (!want) {
      diffs.push({ expression: have.expression, kind: 'extra' });
      continue;
    }
    if (!have) {
      diffs.push({ expression: want.expression, kind: 'missing' });
      continue;
    }
    if (want.expression !== have.expression) {
      diffs.push({ expression: want.expression, kind: 'missing' });
      diffs.push({ expression: have.expression, kind: 'extra' });
      continue;
    }
    if (want.action !== have.action) {
      diffs.push({ expression: want.expression, kind: 'value', field: 'action', expected: want.action, actual: have.action });
    }
    diffValue(want.action_parameters, have.action_parameters, 'action_parameters', want.expression, diffs);
  }
  return diffs;
}

function forHost(rules: ApiRule[], hostname: string, listHost: string): ApiRule[] {
  return rules
    .filter((rule) => hostOf(rule.expression) === hostname)
    .map((rule) => rewrite(rule, hostname, listHost) as ApiRule);
}

/**
 * Rules for `hostname` that differ from the list. Another hostname is ignored.
 * A test hostname is compared after its host is put back to the list host (SDD 4.9.3).
 */
export function compareEdgeRules(list: EdgeList, api: EdgeApi, hostname = list.hostname): EdgeDiff[] {
  const cache = forHost(api.cache.result.rules, hostname, list.hostname);
  const redirects = forHost(api.redirects.result.rules, hostname, list.hostname);
  return [...comparePhase(list.cacheRules, cache), ...comparePhase(list.redirectRules, redirects)];
}

/** Zone settings that differ from the list. Absent API sections are not a difference (NFR-43, NFR-45). */
export function compareZoneSettings(list: EdgeList, api: EdgeApi): EdgeDiff[] {
  const diffs: EdgeDiff[] = [];
  if (api.zoneSettings) {
    const byId = new Map(api.zoneSettings.result.map((setting) => [setting.id, setting.value]));
    for (const id of ZONE_SETTINGS) {
      const expected = list.zone[id];
      const actual = byId.get(id);
      if (actual === undefined) diffs.push({ expression: id, kind: 'missing', expected });
      else if (!Object.is(actual, expected)) diffs.push({ expression: id, kind: 'value', field: 'value', expected, actual });
    }
  }
  if (api.botManagement) {
    const bot = api.botManagement.result;
    const fight = list.zone.bot_fight_mode === 'on';
    const robots = list.zone.managed_robots_txt === 'on';
    if (bot.fight_mode === undefined) diffs.push({ expression: 'bot_fight_mode', kind: 'missing', expected: fight });
    else if (bot.fight_mode !== fight) diffs.push({ expression: 'bot_fight_mode', kind: 'value', field: 'fight_mode', expected: fight, actual: bot.fight_mode });
    if (bot.is_robots_txt_managed === undefined) diffs.push({ expression: 'managed_robots_txt', kind: 'missing', expected: robots });
    else if (bot.is_robots_txt_managed !== robots) {
      diffs.push({ expression: 'managed_robots_txt', kind: 'value', field: 'is_robots_txt_managed', expected: robots, actual: bot.is_robots_txt_managed });
    }
  }
  return diffs;
}

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function getJson(fetchFn: typeof fetch, zoneId: string, token: string, suffix: string): Promise<unknown> {
  const response = await fetchFn(`https://api.cloudflare.com/client/v4/zones/${zoneId}/${suffix}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`check:edge: Cloudflare API answered ${response.status} for ${suffix}`);
  const body = (await response.json()) as { success?: boolean };
  if (body.success === false) throw new Error(`check:edge: Cloudflare API rejected ${suffix}`);
  return body;
}

/** Cache and redirect rulesets. `fetchFn` is the only HTTP call. Errors name the path suffix, not the zone or token. */
export async function readEdgeRules(fetchFn: typeof fetch, zoneId: string, token: string): Promise<Pick<EdgeApi, 'cache' | 'redirects'>> {
  const cache = (await getJson(fetchFn, zoneId, token, 'rulesets/phases/http_request_cache_settings/entrypoint')) as EdgeApi['cache'];
  const redirects = (await getJson(fetchFn, zoneId, token, 'rulesets/phases/http_request_dynamic_redirect/entrypoint')) as EdgeApi['redirects'];
  cache.result.rules ??= [];
  redirects.result.rules ??= [];
  return { cache, redirects };
}

/** Rulesets plus zone settings and bot management. A live call uses this only from `main`. */
export async function readEdgeApi(fetchFn: typeof fetch, zoneId: string, token: string): Promise<EdgeApi> {
  const rules = await readEdgeRules(fetchFn, zoneId, token);
  const zoneSettings = (await getJson(fetchFn, zoneId, token, 'settings')) as EdgeApi['zoneSettings'];
  const botManagement = (await getJson(fetchFn, zoneId, token, 'bot_management')) as EdgeApi['botManagement'];
  return { ...rules, zoneSettings, botManagement };
}

function printDiffs(diffs: EdgeDiff[]) {
  for (const diff of diffs) {
    const field = diff.field ? ` ${diff.field}` : '';
    if (diff.kind === 'value') console.error(`check:edge: ${diff.expression}${field}: expected ${JSON.stringify(diff.expected)} actual ${JSON.stringify(diff.actual)}`);
    else console.error(`check:edge: ${diff.kind} ${diff.expression}${field}`);
  }
}

async function main() {
  const list = loadEdgeList(path.resolve('deploy/cloudflare.yaml'));
  const fixture = argument('--fixture');
  const hostname = argument('--hostname');
  let api: EdgeApi;
  if (fixture) api = JSON.parse(readFileSync(fixture, 'utf8')) as EdgeApi;
  else {
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const zoneId = process.env.CLOUDFLARE_ZONE_ID;
    if (!token || !zoneId) {
      console.error('check:edge: set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID, or pass --fixture');
      process.exit(1);
    }
    api = await readEdgeApi(fetch, zoneId, token);
  }
  const diffs = [...compareEdgeRules(list, api, hostname), ...compareZoneSettings(list, api)];
  const aiBots = api.botManagement?.result.ai_bots_protection;
  if (aiBots !== undefined && aiBots !== 'disabled') {
    console.error(`check:edge: AI bot blocking is on (${aiBots}). It is not a required value.`);
  }
  if (diffs.length) {
    printDiffs(diffs);
    process.exit(1);
  }
  console.log('check:edge: rules match deploy/cloudflare.yaml');
}

if (isMain(import.meta)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
