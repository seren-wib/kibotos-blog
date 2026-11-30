import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareEdgeRules, loadEdgeList, readEdgeRules, type EdgeApi } from '../../../scripts/check-edge';

const KO = '(http.host eq "kibotos.dev" and http.request.uri.path eq "/" and any(http.request.headers["accept-language"][*] contains "ko"))';
const ZONE = '00000000000000000000000000000000';
const TOKEN = 'fixture-token';

function fakeFetch(api: EdgeApi): typeof fetch {
  return async (input) => {
    const url = String(input);
    const prefix = `https://api.cloudflare.com/client/v4/zones/${ZONE}/`;
    if (!url.startsWith(prefix)) throw new Error(`refusing ${url}`);
    const suffix = url.slice(prefix.length);
    const body =
      suffix === 'rulesets/phases/http_request_cache_settings/entrypoint'
        ? api.cache
        : suffix === 'rulesets/phases/http_request_dynamic_redirect/entrypoint'
          ? api.redirects
          : undefined;
    if (!body) throw new Error(`refusing ${url}`);
    return new Response(JSON.stringify(body), { status: 200 });
  };
}

function rewriteHost(value: unknown, from: string, to: string): unknown {
  if (typeof value === 'string') return value.replaceAll(from, to);
  if (Array.isArray(value)) return value.map((item) => rewriteHost(item, from, to));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rewriteHost(item, from, to)]));
  }
  return value;
}

describe('check-edge', () => {
  it('FR-287 compareEdgeRules reports rules that differ from cloudflare.yaml', async () => {
    const list = loadEdgeList('deploy/cloudflare.yaml');
    const fixture = JSON.parse(readFileSync('tests/fixtures/contract/edge-api.json', 'utf8')) as EdgeApi;
    const api = await readEdgeRules(fakeFetch(fixture), ZONE, TOKEN);
    expect(compareEdgeRules(list, api)).toEqual([]);

    const changed = structuredClone(fixture);
    const korean = changed.redirects.result.rules.find((rule) => rule.expression.includes('accept-language'));
    if (!korean) throw new Error('fixture is missing the Korean redirect');
    const from = korean.action_parameters as { from_value: { status_code: number } };
    from.from_value.status_code = 302;
    const differed = await readEdgeRules(fakeFetch(changed), ZONE, TOKEN);
    expect(compareEdgeRules(list, differed)).toEqual([
      {
        expression: KO,
        kind: 'value',
        field: 'action_parameters.from_value.status_code',
        expected: 307,
        actual: 302,
      },
    ]);

    const preview = rewriteHost(fixture, 'kibotos.dev', 'preview.example') as EdgeApi;
    const previewApi = await readEdgeRules(fakeFetch(preview), ZONE, TOKEN);
    expect(compareEdgeRules(list, previewApi, 'preview.example')).toEqual([]);

    const denied: typeof fetch = async () => new Response('no', { status: 403 });
    await expect(readEdgeRules(denied, ZONE, TOKEN)).rejects.toThrow(/answered 403/);
    await expect(readEdgeRules(denied, ZONE, TOKEN)).rejects.not.toThrow(TOKEN);
    await expect(readEdgeRules(denied, ZONE, TOKEN)).rejects.not.toThrow(ZONE);
  });
});
