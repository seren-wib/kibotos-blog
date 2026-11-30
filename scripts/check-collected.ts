// `npm run check:collected` (SDD 4.10.11, 5.6.10, DR-17): every external origin in the CSP
// header must have a matching row in `src/data/privacy/collected.ts`.
import { collected, type CollectedItem } from '../src/data/privacy/collected';
import { contentSecurityPolicy } from '../src/seo/headers';
import { isMain } from './lib';

const ORIGIN = /^https?:\/\/.+$/;

/** Returns sorted unique external `http(s)://` origins found in a CSP header string. */
export function extractCspOrigins(csp: string): string[] {
  const found = new Set<string>();
  for (const directive of csp.split(';')) {
    for (const token of directive.trim().split(/\s+/).slice(1)) {
      if (ORIGIN.test(token)) found.add(token);
    }
  }
  return [...found].sort();
}

/** Returns every CSP external origin that is not covered by any item in `items` (SDD 5.6.10, DR-17). */
export function missingCollectedTools(cspOrigins: string[], items: readonly CollectedItem[]): string[] {
  const covered = new Set(items.flatMap((item) => item.origins));
  return cspOrigins.filter((origin) => !covered.has(origin));
}

if (isMain(import.meta)) {
  const prevAds = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const prevGa = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT = prevAds || 'ca-pub-check';
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = prevGa || 'G-CHECK';
  const origins = extractCspOrigins(contentSecurityPolicy());
  const missing = missingCollectedTools(origins, collected);
  if (missing.length) {
    for (const origin of missing) console.error(`check:collected: CSP origin missing from collected.ts: ${origin}`);
    process.exit(1);
  }
  console.log(`check:collected: ${origins.length} CSP origins covered by ${collected.length} rows`);
}
