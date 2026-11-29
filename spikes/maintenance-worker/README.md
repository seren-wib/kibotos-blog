# Spike: maintenance worker

**Question.** On the Workers Free plan, can one Worker (1) leave responses unchanged while the server answers, (2) still pass edge-cached URLs through as 200 while the server is down, and (3) answer uncached URLs with a 503 maintenance page within 5 seconds? (SDD 3.3; FR-232, FR-237, NFR-5, NFR-33)

**Answer (2026-11-29).** Yes. With the server up, every probed URL returned the same status, cache status and body hash with and without the Worker. With the app stopped, and again with the app and `cloudflared` both stopped, cached URLs stayed 200 HIT, the edge redirect for `/` still answered first, and every uncached URL became the 503 page in 0.61 to 1.03 seconds. A thrown exception fell through to the origin response. The Free plan's Custom Errors feature is not available, so the Worker stays.

## Setup

The 3.2 hostname (`spike.kibotos.dev`) was still in its 24-hour cache probe with the server down, so this spike used a separate tunnel and hostname with the origin on a desktop machine (Windows 11, Node.js 24.19.0, `cloudflared` 2026.10.7). Account IDs, tunnel IDs and addresses are not committed.

| Target | Value |
| --- | --- |
| Origin | `../window-routes` built and started with `next start` on loopback port 3210 |
| Tunnel | `kibotos-spike-2`, hostname `worker-spike.kibotos.dev` → `http://127.0.0.1:3210` (locally managed config) |
| Cache Rule 2 | `(http.host eq "worker-spike.kibotos.dev")`, eligible for cache, origin header decides |
| Single Redirect 3 | `(http.host eq "worker-spike.kibotos.dev" and http.request.uri.path eq "/" and any(http.request.headers["accept-language"][*] contains "ko"))` → `https://worker-spike.kibotos.dev/kr/`, 307. No edge rule for other languages, so `/` with `en-US` shows whether the Worker or the origin answers |
| Worker | `kibotos-spike-maintenance` = `worker.js`, route `worker-spike.kibotos.dev/*`, request limit failure mode "Fail open" |

`probe.sh` sends one request per case from outside and appends to `probe.log`: three warmed URLs, the old-URL 308, a 404, `/` with `ko-KR` and `en-US`, five uncached URLs (unique query) and one request that makes the Worker throw.

## Result

States: A no Worker and server up, B Worker and server up, C Worker with `next start` stopped, D Worker with `next start` and `cloudflared` stopped. Full lines are in `probe.log`.

| # | Check | Result |
| --- | --- | --- |
| 1 | B matches A: 13 of 13 cases have the same status, `cf-cache-status` and body md5 (warmed URLs HIT, uncached MISS, 308, 404, both 307s) | pass |
| 2 | Status the Worker receives when nothing answers | 502 in C (`x-spike-origin-status`). In D it was 502 right after `cloudflared` was killed and 530 (Cloudflare Tunnel error page) 2 minutes later (D2), so both have to be in the replaced set |
| 3 | Time to the 503 page for 5 uncached URLs (NFR-33, 5 s limit) | C 0.61 to 0.91 s, D 0.87 to 1.03 s, D2 0.44 to 0.49 s; Worker subrequest 426 ms on one D sample. pass |
| 4 | Single Redirect runs before the Worker | `/` with `ko-KR` gets the edge 307 in C and D; `/` with `en-US` (no edge rule) gets the 503 page. pass |
| 5 | A throw with `ctx.passThroughOnException()` falls through | the throwing request returned the origin's 502 in C and D, 530 in D2, and 200 MISS in A and B. pass |
| 6 | Free plan request limit | the route dialog states 100,000 Worker requests per day on Free, with "Fail open (proceed)" as an option. Daily request count not measured |
| 7 | Custom error pages without a Worker | the Error Pages screen says Custom Errors are included with Pro, Business and Enterprise. Not available on Free |

Measured on 2026-11-29 with `curl` from the same desktop; times include the round trip from Korea.
