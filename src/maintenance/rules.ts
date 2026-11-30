import type { Locale } from '../content/types';

// The blog's share of the seren-infra maintenance Worker config (SDD 4.12.1, 5.6.8).
// Key names match that Worker's `ProjectConfig`. The Worker does the real check.
export type MaintenanceRules = {
  localePrefixes: string[];
  defaultLocale: Locale;
  nonPagePrefixes: string[];
  nonPageHeaders: string[];
};

// Locale prefixes are DR-1's two languages. A path is not a page when its last
// segment has a dot, it sits under a non-page prefix, or the request carries a
// non-page header (SDD 4.12.2, FR-285, FR-286). `Accept` is not one of those headers.
export const rules: MaintenanceRules = {
  localePrefixes: ['/kr/', '/en/'],
  defaultLocale: 'kr',
  nonPagePrefixes: ['/_next/', '/data/', '/og/', '/static/'],
  nonPageHeaders: ['RSC'],
};

/** True when `request` is a page under `rules` (SDD 5.6.8, FR-286). */
export function isPageRequest(rules: MaintenanceRules, request: Request): boolean {
  const path = new URL(request.url).pathname;
  const last = path.slice(path.lastIndexOf('/') + 1);
  if (last.includes('.')) return false;
  if (rules.nonPagePrefixes.some((prefix) => path.startsWith(prefix))) return false;
  return !rules.nonPageHeaders.some((header) => request.headers.has(header));
}
