# Spike: two tunnel replicas

**Question.** With `cloudflared` running for one tunnel on two machines, (1) how are requests split between them, (2) does stopping one `cloudflared` fail any request, and (3) can a release built on one machine be copied to a Google Cloud VM and started there as is? (SDD 3.4; FR-238 to FR-240, NFR-36)

**Answer (2026-11-29).** Requests are not split. 1,000 of 1,000 requests, and 200 of 200 in a second run, went to one replica, so a second replica adds failover, not capacity. Stopping that replica's `cloudflared` with SIGTERM failed none of 70 requests sent once per second; the other replica answered from 3 seconds after the signal, and a request already in progress finished on the stopping replica before it exited. A release built on Windows ran on the Linux VM after `npm ci --omit=dev`. The VM's daily bill was not measured.

## Setup

Account IDs, tunnel IDs and addresses are not committed.

| Target | Value |
| --- | --- |
| Tunnel | `kibotos-spike-2` (the one from `../maintenance-worker`), hostname `replica-spike.kibotos.dev` → `http://127.0.0.1:3211`, no Cache Rule, so every request reaches a replica |
| Replica 1 | desktop, Windows 11, `cloudflared` 2026.10.7, connected to Seoul edge locations |
| Replica 2 | Google Cloud `e2-micro` in `us-central1-a` (x86_64, 2 vCPU, 952 MB), Ubuntu 26.04, `cloudflared` 2026.11.2 and Node.js 22.22.1 from apt, connected to Chicago edge locations. Same credentials file and a config with only the replica hostname |
| Origin | `node-id.mjs` on each replica answers `node=<name>`; `?sleep=<ms>` holds the response |

Requests were sent with `curl` from the desktop in Korea. Raw lines are in `split.txt` (first run) and `stop.txt`.

## Result

| # | Check | Result |
| --- | --- | --- |
| 1 | Split of 1,000 requests (10 in parallel, 58 s) | `gcp-vm` 1,000, `desktop` 0. A second run of 200: `gcp-vm` 200. All traffic went to one replica even though the requests entered at a Seoul edge and the other replica was connected there |
| 2 | 1-second requests while the serving replica's `cloudflared` gets SIGTERM | 70 of 70 were 200, no 5xx. Last answer from `gcp-vm` 1 s after the signal, first from `desktop` 3 s after. A request with an 8 s hold sent 1 s before the signal returned 200 from `gcp-vm` in 8.5 s; `cloudflared` logged "no more connections active and exiting" 7 s after the signal |
| 3 | Release copied to the VM and started | `.next` (without `.next/cache`), `public` (image links dereferenced), `package.json`, `package-lock.json`, `next.config.mjs` and the fixture content: 2.5 MB tarball, 6 s to copy. `npm ci --omit=dev` 21 s (142 packages), `next start` ready in 1.5 s. `/kr/`, two posts 200, `/kr/nope/` 404, old URL 308, `/` with `ko-KR` 307 to `/kr/`. Built with Node.js 24.19.0 on Windows, run with 22.22.1 on Linux x86_64. Memory in use on the VM with `next start` up: 527 of 952 MB |
| 4 | One day's Google Cloud bill for the VM | not measured. The project runs on the free trial credit; read the billing report one day after 2026-11-29 |

Not measured: `deploy node add` and `node remove` themselves (they do not exist yet), and the split when replicas sit in the same region.
