/** @type {import('next').NextConfig} */
export default {
  trailingSlash: true,
  // Next's own slash redirect runs before proxy.ts and would add a second hop
  // to old URLs that also lack a locale prefix. proxy.ts does both in one 308.
  skipTrailingSlashRedirect: true,
  // URLs that match no route at all (outside /kr/ and /en/) get app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  // Same format as the old blog's data/redirects.js (path-to-regexp sources).
  async redirects() {
    return [
      { source: '/blog/old-post', destination: '/kr/blog/dev/git/post-a/', permanent: true },
      { source: '/:locale(kr|en)/blog/git/:slug', destination: '/:locale/blog/dev/git/:slug/', permanent: true },
    ];
  },
  // Images live in the content folder and are linked into public/static/images (see scripts/link-images.mjs).
  async headers() {
    return [
      { source: '/static/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
