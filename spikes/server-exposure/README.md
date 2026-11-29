# Spike: server exposure

**Question.** Can the blog on a home server be reached over HTTPS through a Cloudflare Tunnel with no inbound port on the router? Does the edge cache answer 200 while the server is down? Can `/` be redirected at the edge with a 307 that depends on `Accept-Language`? Does all of it work on the Free plan?

**Answer (2026-11-29).** Yes on the Free plan, with one measurement still running. A test subdomain reached the app over HTTPS through the tunnel with no router change. With the app and `cloudflared` both stopped, URLs that were already in the edge cache still returned 200 (HIT) and `/` still returned the 307 for the visitor's language. A URL that was not cached returned 530. Whether the cache holds for 24 hours is being measured.

## What the documentation says

Read on 2026-11-29 from developers.cloudflare.com.

| Topic | Finding |
| --- | --- |
| Tunnel | Available on all plans. Outbound-only connections from `cloudflared` (port 7844, TCP and UDP). A hostname is attached with a CNAME to `<UUID>.cfargotunnel.com`; the visitor-facing certificate comes from Universal SSL |
| HTML caching | Not cached by default. A Cache Rule with "Eligible for cache" turns it on; Free has 10 Cache Rules. The edge follows the origin's `s-maxage` |
| Origin down | A fresh object in the edge cache is served as a HIT. Retention is not guaranteed (eviction by popularity and cache size). Cache Reserve is paid. An uncached URL gets error 1033 (HTTP 530) when the tunnel is disconnected |
| Stale content | `stale-if-error` is ignored when `s-maxage` is present. Always Online exists on all plans but is documented for 520 to 527; whether a disconnected tunnel (530) triggers it is not stated |
| Redirect at the edge | Single Redirects: 10 rules on Free, status 307 allowed, request headers usable in the expression. `http.request.accepted_languages` is Transform Rules only, so the rule has to use `http.request.headers["accept-language"]` |
| Purge | Purge everything and purge by URL through the API on all plans; purge everything is limited to 5 requests per minute on Free |
| Web Analytics | No cookies or localStorage. Counts `history.pushState` navigations. Script host `static.cloudflareinsights.com`; reporting host `cloudflareinsights.com` with a manual install |

## Steps

Each step changes something outside this repository. The test hostname is written as `<spike-host>` (2026-11-30 change: it was written out before); tunnel IDs, account IDs, the server's host name and its addresses are never committed.

| # | Step | Check |
| --- | --- | --- |
| 1 | Install `cloudflared` on the server, create a tunnel, attach a test hostname (a subdomain, not the apex) to the spike app on loopback | `curl` from outside returns 200 over HTTPS; ports 80 and 443 on the home address stay closed |
| 2 | Add a Cache Rule for the test hostname: eligible for cache, edge TTL from the origin header | Second request shows `cf-cache-status: HIT` |
| 3 | Stop the app process, request the cached post URL again, then after 1 hour and after 24 hours | 200 with HIT each time; an uncached URL shows what the visitor gets |
| 4 | Add two Single Redirect rules for `/` on the test hostname and request `/` with the app stopped | 307 to `/kr/` for `ko-KR`, 307 to `/en/` otherwise |
| 5 | Request a post URL with the `rsc` header and no `_rsc` query, then the same URL as a browser | The 307 is not served from cache to the second request |
| 6 | Remove the test hostname, rules and tunnel route | Nothing from the spike is left in the account |

The app to expose is `../window-routes` (`npm run build && npm run start`).

## Values used

| Target | Value |
| --- | --- |
| Server | `cloudflared` 2026.11.2 and Node.js 22.22.1 from apt; `../window-routes` built and started on loopback port 3210 |
| Tunnel | One tunnel, published application `<spike-host>` → `http://localhost:3210`. The CNAME to `<tunnel id>.cfargotunnel.com` was created by Cloudflare |
| Cache Rule | `(http.host eq "<spike-host>")`, eligible for cache, no Edge TTL setting (origin header decides) |
| Single Redirect 1 | `(http.host eq "<spike-host>" and http.request.uri.path eq "/" and any(http.request.headers["accept-language"][*] contains "ko"))` → `https://<spike-host>/kr/`, 307 |
| Single Redirect 2 | `(http.host eq "<spike-host>" and http.request.uri.path eq "/")` → `https://<spike-host>/en/`, 307, ordered after rule 1 |

## Result

Measured on 2026-11-29 with `curl` from another machine; every request went to the same edge location.

| # | Check | Result |
| --- | --- | --- |
| 1 | HTTPS 200 through the tunnel, no router change | pass (ports 80 and 443 on the home address were not scanned) |
| 2 | Cache: `DYNAMIC` before the rule, then MISS, HIT, HIT | pass |
| 3 | App stopped, tunnel up: 3 warmed URLs 200 HIT with the body; an uncached URL 502 | pass |
| 4 | App and `cloudflared` stopped: 3 warmed URLs 200 HIT with the body; an uncached URL 530 | pass |
| 5 | `/` at the edge: 307 to `/kr/` for `ko-KR`, to `/en/` for `en-US` and for no header, in all three server states (9 of 9) | pass |
| 6 | The 307 an RSC request gets without `_rsc` is `BYPASS`, and the next plain request is 200 HTML | pass |
| 7 | Once HTML is cached for a URL, a request with only the `rsc: 1` header gets that HTML (200 HIT) | pass (recorded) |
| 8 | Still 200 HIT after 1, 6 and 24 hours with everything stopped | running |

Three things to keep in mind for the real setup:

- Check 7: once HTML is cached for a URL, a request with the `rsc` header and no `_rsc` query gets that HTML, because the edge does not vary on `rsc`. Next's client always adds `_rsc`, so real navigations use a separate cache entry. Do not strip `_rsc` from the cache key.
- `contains "ko"` is looser than the origin rule in `proxy.ts` (language code equal to `ko` or starting with `ko-`).
- The account's Browser Cache TTL was the default: a cached page whose origin sent only `s-maxage=31536000` came back as `max-age=14400, s-maxage=31536000`. The real zone sets Browser Cache TTL to "Respect Existing Headers".

The test hostname, the three rules and the tunnel are removed when check 8 finishes.
