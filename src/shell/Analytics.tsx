const BEACON = 'https://static.cloudflareinsights.com/beacon.min.js';

/**
 * Cloudflare Web Analytics beacon (SDD 4.8.8, FR-175, NFR-30). `spa: true` makes it count
 * `history.pushState` too, so window opens are counted. No token (local, CI): nothing.
 */
export function Analytics({ token = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN }: { token?: string }) {
  if (!token) return null;
  return <script defer src={BEACON} data-cf-beacon={JSON.stringify({ token, spa: true })} />;
}
