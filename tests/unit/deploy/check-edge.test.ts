import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareEdgeRules, loadEdgeList, type EdgeApi } from '../../../scripts/check-edge';

const KO = '(http.host eq "kibotos.dev" and http.request.uri.path eq "/" and any(http.request.headers["accept-language"][*] contains "ko"))';

function rewriteHost(value: unknown, from: string, to: string): unknown {
  if (typeof value === 'string') return value.replaceAll(from, to);
  if (Array.isArray(value)) return value.map((item) => rewriteHost(item, from, to));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rewriteHost(item, from, to)]));
  }
  return value;
}

describe('check-edge', () => {
  it('FR-287 compareEdgeRules reports rules that differ from cloudflare.yaml', () => {
    const list = loadEdgeList('deploy/cloudflare.yaml');
    const api = JSON.parse(readFileSync('tests/fixtures/contract/edge-api.json', 'utf8')) as EdgeApi;
    expect(compareEdgeRules(list, api)).toEqual([]);

    const changed = structuredClone(api);
    const korean = changed.redirects.result.rules.find((rule) => rule.expression.includes('accept-language'));
    if (!korean) throw new Error('fixture is missing the Korean redirect');
    const from = korean.action_parameters as { from_value: { status_code: number } };
    from.from_value.status_code = 302;
    expect(compareEdgeRules(list, changed)).toEqual([
      {
        expression: KO,
        kind: 'value',
        field: 'action_parameters.from_value.status_code',
        expected: 307,
        actual: 302,
      },
    ]);

    const preview = rewriteHost(api, 'kibotos.dev', 'preview.example') as EdgeApi;
    expect(compareEdgeRules(list, preview, 'preview.example')).toEqual([]);
  });
});
