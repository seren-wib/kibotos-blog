# Spike: server exposure

**Question.** Can the blog on a home server be reached over HTTPS through a Cloudflare Tunnel with no inbound port on the router? Does the edge cache answer 200 while the server is down? Can `/` be redirected at the edge with a 307 that depends on `Accept-Language`? Does all of it work on the Free plan?

**Answer (2026-11-29).** Not run yet. The official documentation says yes to all four on the Free plan, with two caveats listed below. The owner approved the steps that change the Cloudflare account, DNS and the server on 2026-11-29 (test subdomain only, the apex is not touched); they have not been run yet, so this spike has no measured result.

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

## Steps (approved, not run yet)

Each step changes something outside this repository. Names and addresses are filled in when the step is run and are never committed.

| # | Step | Check |
| --- | --- | --- |
| 1 | Install `cloudflared` on the server, create a tunnel, attach a test hostname (a subdomain, not the apex) to the spike app on loopback | `curl` from outside returns 200 over HTTPS; ports 80 and 443 on the home address stay closed |
| 2 | Add a Cache Rule for the test hostname: eligible for cache, edge TTL from the origin header | Second request shows `cf-cache-status: HIT` |
| 3 | Stop the app process, request the cached post URL again, then after 1 hour and after 24 hours | 200 with HIT each time; an uncached URL shows what the visitor gets |
| 4 | Add two Single Redirect rules for `/` on the test hostname and request `/` with the app stopped | 307 to `/kr/` for `ko-KR`, 307 to `/en/` otherwise |
| 5 | Request a post URL with the `rsc` header and no `_rsc` query, then the same URL as a browser | The 307 is not served from cache to the second request |
| 6 | Remove the test hostname, rules and tunnel route | Nothing from the spike is left in the account |

The app to expose is `../window-routes` (`npm run build && npm run start`).

## Result

Filled in after the steps run. Until then `docs/specs/sdd/3-spikes.md` lists these as not confirmed.
