# kibotos-blog

[**Why**](#why) | [**Quickstart**](#quickstart) | [**How it works**](#how-it-works) | [**Documents**](#documents) | [**Contribution**](#contribution)

**kibotos-blog** is the rebuild of the [kibotos.dev](https://kibotos.dev) tech blog **without a blog starter**: a **desktop-style window UI**, built with Next.js and **shipped as one container image** (code and posts together) to a self-hosted Kubernetes cluster run from [seren-infra](https://github.com/seren-wib/seren-infra), behind Cloudflare. **The blog itself is not implemented yet.** This repository holds the design documents and the spikes that settled the open design questions, and kibotos.dev still serves the old blog.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Status: design](https://img.shields.io/badge/status-design-blue.svg)](#updates)

[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

## Updates

- [2026/11/30] **Kubernetes rewrite of the documents.** The laptop server deployment (nginx, release folders, a standby VM) is replaced by a build Job that bakes code and content into one image, pushes it to GHCR, and lets Argo CD in seren-infra roll it out. The installation plan (SIP) is added to the document list.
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
- **Self-hosting.** `next start` in a container on a home Kubernetes cluster, with Cloudflare's cache in front. The cluster, Tunnel and backups live in a separate infrastructure repository.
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
  <img src="docs/images/system-architecture.drawio.svg" alt="A visitor's request goes through the Cloudflare edge and the shared maintenance Worker, then through the Tunnel, cloudflared and the Gateway to two stateless blog Pods running next start. A build Job on the content node clones main, reads the content folder read-only, builds one image with BuildKit and pushes it to GHCR; Argo CD and Image Updater in seren-infra roll it out, and a PostSync Job purges and warms the Cloudflare cache. The content folder is backed up to Google Drive." width="860">
</p>

A request that is in Cloudflare's cache is answered at the edge. Otherwise it goes through the Tunnel and the cluster Gateway to a blog Pod, where Next.js serves pages that were built ahead of time. There is no database, and the Pods hold no state: everything they serve is inside the image.

A few details:

- **One image per release.** The tag is `<code sha7>-<content hash7>`. A build whose tag already exists is skipped. Rolling back means going back to the previous tag.
- **Two ways to start a build.** The operator runs `deploy/build.sh` to publish posts; a CronJob polls `main` every 5 minutes for code changes.
- **Origin down.** Cached pages stay up while Cloudflare keeps them. For other pages the shared maintenance Worker answers with a 503 page; the blog only supplies which paths are pages.
- **Content is not in the repository.** Posts, images and the glossary live in a folder on one cluster node. CI builds and tests with fixture content and builds the Dockerfile without pushing.
- **A contract with the infrastructure repo.** Port, health URL, env and Secret names, node label and the Cloudflare rules the blog needs are listed in SRS 3.15 and SDD 10; CI checks the manifest side against seren-infra's repository.

## Documents

The stage documents are in Korean, in [docs/specs/](docs/specs/README.md). Read-only copies are synced to the [Drive folder](https://drive.google.com/drive/folders/1EHGvKWFltygLf5NS57JaJqGm6OT_xzRD).

| Document | Folder |
| --- | --- |
| Project plan | [docs/specs/spmp/](docs/specs/spmp/README.md) |
| Requirements | [docs/specs/srs/](docs/specs/srs/README.md) |
| Design | [docs/specs/sdd/](docs/specs/sdd/README.md) |
| Test plan | [docs/specs/stp/](docs/specs/stp/README.md) |
| Installation plan | [docs/specs/sip/](docs/specs/sip/README.md) |

## Contribution

Reports of wrong or contradicting statements in the documents are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

If the spike results are useful to you, a ⭐ helps other people find them.

## License

The code, documents, pictures, logo and cursors in this repository are under [MIT](LICENSE). The fonts in `public/fonts/` are not: each is under the SIL Open Font License 1.1, with its license text and copyright line next to it ([Galmuri11](public/fonts/OFL-galmuri11.txt), [DotGothic16](public/fonts/OFL-dotgothic16.txt)).

Posts, post images and the glossary are not in this repository, so the license does not cover them.
