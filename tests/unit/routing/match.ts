import { compile, match } from 'path-to-regexp';

export type Rule = { source: string; destination: string; permanent: boolean };

const id = (x: string) => x;

// Where Next.js `redirects()` sends a path: the first rule whose source matches, with its params
// put into the destination. null when no rule matches. Same path-to-regexp major as Next.js.
export function resolveRedirect(rules: Rule[], path: string): string | null {
  for (const rule of rules) {
    const hit = match(rule.source, { decode: id })(path);
    if (!hit) continue;
    if (/^https?:\/\//.test(rule.destination)) {
      const url = new URL(rule.destination);
      return url.origin + compile(url.pathname, { encode: id })(hit.params as object);
    }
    return compile(rule.destination, { encode: id })(hit.params as object);
  }
  return null;
}

export type HeaderRule = { source: string; headers: { key: string; value: string }[] };

// The value Next.js `headers()` gives a path for one header: every matching rule applies in order,
// so a later rule overrides an earlier one with the same key. undefined when no rule sets it.
export function resolveHeader(rules: HeaderRule[], path: string, key: string): string | undefined {
  let value: string | undefined;
  for (const rule of rules) {
    if (!match(rule.source, { decode: id })(path)) continue;
    const header = rule.headers.find((h) => h.key.toLowerCase() === key.toLowerCase());
    if (header) value = header.value;
  }
  return value;
}
