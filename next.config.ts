import type { NextConfig } from 'next';
import { legacyRedirects } from './src/redirects/legacy';
import { responseHeaders } from './src/seo/headers';

const nextConfig: NextConfig = {
  // Every address ends in / (DR-3).
  trailingSlash: true,
  // proxy.ts fixes the trailing slash and the locale prefix in one redirect (SDD 3.1, FR-164).
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  redirects: async () => legacyRedirects(),
  headers: async () => responseHeaders(),
};

export default nextConfig;
