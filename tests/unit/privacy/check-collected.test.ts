import { describe, expect, it } from 'vitest';
import { extractCspOrigins, missingCollectedTools } from '../../../scripts/check-collected';
import { collected } from '../../../src/data/privacy/collected';
import { contentSecurityPolicy } from '../../../src/seo/headers';

describe('check-collected', () => {
  it('DR-17 extractCspOrigins collects unique external origins from a CSP header', () => {
    const origins = extractCspOrigins(
      "default-src 'self'; script-src 'self' https://giscus.app https://static.cloudflareinsights.com; connect-src 'self' https://giscus.app https://godbolt.org",
    );
    expect(origins).toEqual([
      'https://giscus.app',
      'https://godbolt.org',
      'https://static.cloudflareinsights.com',
    ]);
  });

  it('DR-17 missingCollectedTools reports CSP origins not listed in collected.ts', () => {
    expect(missingCollectedTools(['https://giscus.app', 'https://unknown.example'], collected)).toEqual([
      'https://unknown.example',
    ]);
  });

  it('DR-17 every CSP external origin in headers.ts has a row in collected.ts', () => {
    const prevAds = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
    const prevGa = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    try {
      process.env.NEXT_PUBLIC_ADSENSE_CLIENT = 'ca-pub-test';
      process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST';
      const origins = extractCspOrigins(contentSecurityPolicy());
      expect(missingCollectedTools(origins, collected)).toEqual([]);
    } finally {
      if (prevAds === undefined) delete process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
      else process.env.NEXT_PUBLIC_ADSENSE_CLIENT = prevAds;
      if (prevGa === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
      else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = prevGa;
    }
  });
});
