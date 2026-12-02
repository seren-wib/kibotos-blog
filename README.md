# kibotos-blog

[**Why**](#why) | [**Quickstart**](#quickstart) | [**How it works**](#how-it-works) | [**Documents**](#documents) | [**Contribution**](#contribution)

**kibotos-blog** is the rebuild of the [kibotos.dev](https://kibotos.dev) tech blog **without a blog starter**: a **desktop-style window UI**, built with Next.js and **shipped as one container image** (code and posts together) to a self-hosted Kubernetes cluster run from [seren-infra](https://github.com/seren-wib/seren-infra), behind Cloudflare.

[![CI](https://github.com/seren-wib/kibotos-blog/actions/workflows/ci.yml/badge.svg)](https://github.com/seren-wib/kibotos-blog/actions/workflows/ci.yml)
[![Node.js 24](https://img.shields.io/badge/node-24-339933.svg?logo=node.js)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Status: live](https://img.shields.io/badge/status-live-brightgreen.svg)](#updates)

[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

## Updates

- [2026/12/02] **Automated Semantic Versioning and GitHub Releases.** Added `release-please` on `main` to bump `package.json`, maintain `CHANGELOG.md`, and publish `vX.Y.Z` tags and GitHub Releases from Conventional Commits (starting at `1.0.0`).
- [2026/12/01] **v50 UI polish, sitemap resubmission, and AdSense verification.** Applied the remaining v50 canvas styles (self-hosted fonts, taskbar/tray, window glyphs, custom giscus CSS with CORS) and added `ads.txt` + `google-adsense-account` meta. Resubmitted `https://kibotos.dev/sitemap.xml` in Search Console (271 pages discovered).
- [2026/11/30] **Implementation and DNS cutover.** Implemented the desktop shell, window manager, posts/glossary/search/RSS/profile/playground/notices/privacy/consent/ads/GA4 modules, build Job scripts, and container image. Switched `kibotos.dev` to the self-hosted cluster via Cloudflare Tunnel and moved the legacy site to `archive.kibotos.dev`.
- [2026/11/29] **Design documents and four spikes.** Project plan, requirements, design and test plan. Spikes: window routes (62 of 62 checks pass), server exposure through Cloudflare Tunnel (7 of 8 account checks pass; edge cache held 22h 19m after origin shutdown, 24h not measured), maintenance page Worker, and two tunnel replicas.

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

Run the blog locally with the bundled fixture content (`tests/fixtures/content/`):

### Requirements

- **Node.js** 24 (checked with 24.19.0 on Windows 11 and Linux CI)
- Port **3000** free

### 1. Clone and install

```bash
git clone https://github.com/seren-wib/kibotos-blog.git
cd kibotos-blog
npm ci
```

### 2. Build and run

```bash
CONTENT_DIR=tests/fixtures/content npm run build
npm run start
```

Open `http://localhost:3000/kr/` or `http://localhost:3000/en/`. To run the unit and component test suite:

```bash
npm test
```

The pre-design spikes live under [spikes/](spikes/) (each has its own README).

## How it works

This architecture runs in production behind Cloudflare for [kibotos.dev](https://kibotos.dev).

<p align="center">
  <img src="docs/images/system-architecture.drawio.svg" alt="A visitor's request goes through the Cloudflare edge and the shared maintenance Worker, then through the Tunnel, cloudflared and the Gateway to two stateless blog Pods running next start. A build Job on the content node clones main, reads the content folder read-only, builds one image with BuildKit and pushes it to GHCR; Argo CD and Image Updater in seren-infra roll it out, and a PostSync Job purges and warms the Cloudflare cache. The content folder is backed up to Google Drive." width="860">
</p>

A request that is in Cloudflare's cache is answered at the edge. Otherwise it goes through the Tunnel and the cluster Gateway to a blog Pod, where Next.js serves pages that were built ahead of time. There is no database, and the Pods hold no state: everything they serve is inside the image.

A few details:

- **One image per release.** The tag is `<code sha7>-<content hash7>`. A build whose tag already exists is skipped. Rolling back means going back to the previous tag.
- **Semantic Versioning for code releases.** `release-please` watches Conventional Commits on `main`, maintains a release PR that bumps `package.json` and `CHANGELOG.md`, and creates a `vX.Y.Z` GitHub Release on merge. Content-only publishes only change the container image tag (`<code sha7>-<content hash7>`) and do not bump the code version.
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
