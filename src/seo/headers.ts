// Response headers that `next.config.ts` gives `headers()`: security headers on every response (SDD 9)
// and the `Cache-Control` table for `public/` files (SDD 4.9.3). Pages, redirects and 404s keep the
// Next.js defaults.

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

const ADSENSE = ['https://pagead2.googlesyndication.com'];
const GTM = 'https://www.googletagmanager.com';

// The CSP of SDD 9.1. AdSense and GA4 origins join only in builds that set their values (FR-229).
export function contentSecurityPolicy(): string {
  const ads = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ? ADSENSE : [];
  const ga = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const directives: [string, string[]][] = [
    ['default-src', ["'self'"]],
    [
      'script-src',
      ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'https://giscus.app', 'https://static.cloudflareinsights.com', ...ads, ...(ga ? [GTM] : [])],
    ],
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:', 'blob:', ...ads, ...(ga ? [GTM, 'https://*.google-analytics.com'] : [])]],
    ['font-src', ["'self'"]],
    [
      'connect-src',
      ["'self'", 'https://godbolt.org', 'https://cloudflareinsights.com', ...ads, ...(ga ? [GTM, 'https://*.google-analytics.com', 'https://*.google.com'] : [])],
    ],
    ['frame-src', ["'self'", 'blob:', 'https://giscus.app', ...ads]],
    ['worker-src', ["'self'", 'blob:']],
    ['frame-ancestors', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
  ];
  return directives.map(([name, values]) => `${name} ${values.join(' ')}`).join('; ');
}

const EDGE_ONLY = 'public, max-age=0, s-maxage=31536000';
const IMMUTABLE = 'public, max-age=31536000, immutable';

const cache = (value: string, sources: string[]): HeaderRule[] =>
  sources.map((source) => ({ source, headers: [{ key: 'Cache-Control', value }] }));

export function responseHeaders(): HeaderRule[] {
  return [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
    // Data files, feeds and crawler files: kept at the edge, checked by the browser every time.
    ...cache(EDGE_ONLY, [
      '/data/:path*',
      '/feed.xml',
      '/en/feed.xml',
      '/tags/:tag/feed.xml',
      '/en/tags/:tag/feed.xml',
      '/sitemap.xml',
      '/robots.txt',
      '/ads.txt',
    ]),
    // Pictures, fonts and playground engines: names change when contents change (NFR-4).
    ...cache(IMMUTABLE, [
      '/static/images/:path*',
      '/scene/:path*',
      '/logo.png',
      '/cursors/:path*',
      '/favicon.ico',
      '/og/:path*',
      '/fonts/:path*',
      '/static/playground/:path*',
    ]),
    // giscus.app loads this stylesheet from another origin, so the file needs a CORS header.
    {
      source: '/static/giscus/:path*',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=86400, s-maxage=31536000' },
        { key: 'Access-Control-Allow-Origin', value: '*' },
      ],
    },
    // The uptime check must reach the Pod, not the edge cache (SDD 4.9.3).
    ...cache('no-store', ['/healthz.txt']),
  ];
}
