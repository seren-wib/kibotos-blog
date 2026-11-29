# kibotos-blog

[**Why**](#why) | [**Quickstart**](#quickstart) | [**How it works**](#how-it-works) | [**Documents**](#documents) | [**Contribution**](#contribution)

**kibotos-blog** is the rebuild of the [kibotos.dev](https://kibotos.dev) tech blog **without a blog starter**: a **desktop-style window UI**, built with Next.js and **self-hosted on a home laptop server** behind Cloudflare Tunnel. **The blog itself is not implemented yet.** This repository holds the design documents and the spikes that settled the open design questions, and kibotos.dev still serves the old blog.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Status: design](https://img.shields.io/badge/status-design-blue.svg)](#updates)

[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

## Updates

- [2026/11/29] **Design documents and four spikes.** Project plan, requirements, design and test plan. Spikes: window routes (62 of 62 checks pass), server exposure through Cloudflare Tunnel (7 of 8 account checks pass, the 24-hour cache check is not measured), maintenance page Worker, and two tunnel replicas.

## Table of Contents

- [Why](#why)
- [Quickstart](#quickstart)
- [How it works](#how-it-works)
- [Documents](#documents)
- [Contribution](#contribution)
- [License](#license)

## Why

- The old blog is built on a blog starter, so changing the UI means working against the starter's structure.
- It is hosted on Vercel, where it hit the deployment storage limit.
- A move can lose search indexing and break existing links.

What the rebuild does about each:

- **Its own code and design tokens.** A desktop, a window manager, a taskbar and a start menu.
- **Self-hosting.** `next start` on a laptop server, with Cloudflare's cache in front.
- **Old links keep working.** The design puts the post body in the server HTML and sends old URLs to the new ones in one redirect.

## Quickstart

There is no blog to run yet. What runs today is the spike code. These steps run the window routes spike, which checks that a post can be a static page with its own URL and also open as a window over the home screen.

### Requirements

- **Node.js** 22 or later (checked with 24.19.0 on Windows 11)
- An installed **Chrome or Edge**. The checks drive it; no browser is downloaded.
- Port **3210** free

### 1. Clone and install

```bash
git clone https://github.com/seren-wib/kibotos-blog.git
cd kibotos-blog/spikes/window-routes
npm install
```

### 2. Build

```bash
npm run build
```

### 3. Check it

```bash
npm run check
```

It starts `next start`, prints one line per check and the pass count, and exits non-zero if any check fails. On 2026-11-29 a fresh clone passed 62 of 62, and the three steps after the clone took 48 seconds together.

<p align="center">
  <img src="docs/images/window-routes-check.svg" alt="End of the check output: checks 56 to 62 pass, 62 of 62 passed" width="860">
</p>

The other spikes need a Cloudflare account, and one also needs a second machine. Each has its own README under [spikes/](spikes/).

## How it works

This is the designed system. It is not deployed yet.

<p align="center">
  <img src="docs/images/system-architecture.drawio.svg" alt="A visitor's request goes through the Cloudflare edge and a maintenance Worker, then through the Tunnel to cloudflared, nginx and Next.js on the laptop server; a Google Cloud VM on the same Tunnel takes over if the server's cloudflared disconnects; the deploy command builds a release from the content folder, sends it to the VM, switches nginx and purges the Cloudflare cache" width="860">
</p>

A request that is in Cloudflare's cache is answered at the edge. Otherwise it goes through the Tunnel to the server, where Next.js serves pages that were built ahead of time. There is no database.

A few details:

- **No inbound port.** `cloudflared` opens the connection from the server to Cloudflare.
- **Server down.** Cached pages stay up while Cloudflare keeps them. For other pages the Worker is designed to answer with a 503 maintenance page.
- **Failover, not load balancing.** In the replica spike, 1,000 of 1,000 requests went to one of two replicas, so the Google Cloud VM is a standby.
- **Content is not in the repository.** Posts, images and the glossary live in a folder on the server. Tests will use fixture content.

## Documents

The stage documents are in Korean, in [docs/specs/](docs/specs/README.md). Read-only copies are synced to the [Drive folder](https://drive.google.com/drive/folders/1EHGvKWFltygLf5NS57JaJqGm6OT_xzRD).

| Document | Folder |
| --- | --- |
| Project plan | [docs/specs/spmp/](docs/specs/spmp/README.md) |
| Requirements | [docs/specs/srs/](docs/specs/srs/README.md) |
| Design | [docs/specs/sdd/](docs/specs/sdd/README.md) |
| Test plan | [docs/specs/stp/](docs/specs/stp/README.md) |

## Contribution

Reports of wrong or contradicting statements in the documents are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

If the spike results are useful to you, a ⭐ helps other people find them.

## License

[MIT](LICENSE). Posts, images and the glossary are not in this repository, so the license does not cover them.
