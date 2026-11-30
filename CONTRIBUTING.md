# Contributing

## Where a change goes

| Change | Goes to |
| --- | --- |
| Scope, schedule, cost, risk | `docs/specs/spmp/` (decision in `8-decisions.md`) |
| Requirement (`DR`, `FR`, `NFR`, `UC`) | `docs/specs/srs/` (policy in `7-decisions.md`) |
| Design or technical choice | `docs/specs/sdd/` (reason in `12-rationale.md`) |
| Test, CI, rehearsal or acceptance plan | `docs/specs/stp/` |
| Installation steps, environments, deploy and switch procedure | `docs/specs/sip/` |
| System architecture picture | `docs/images/system-architecture.drawio.svg` |
| Experiment that settles a design question | `spikes/<name>/`, result in SDD section 3 |
| Value the blog gives the infrastructure (port, env and Secret names, node label, Cloudflare rules) | SRS 3.15 and SDD 10 here, plus a paired pull request in [seren-infra](https://github.com/seren-wib/seren-infra) `projects/kibotos-blog/` (SIP 2.6) |
| Cluster, Tunnel, Gateway, backups, maintenance page | Not this repo. [seren-infra](https://github.com/seren-wib/seren-infra) owns them. |
| Post, image, glossary entry, notice | Not this repo. It lives in the content folder on a cluster node. |

## Workflow: GitHub Flow

1. Open an issue for the work, or pick up an existing one. A trivial change (a typo, one
   link, a one-line doc fix) goes straight to a pull request.
2. Branch off `main`. Branch names describe the work: `docs/installation-plan`,
   `feat/window-manager`, `fix/legacy-redirect`.
3. Open a pull request that links the issue (`Fixes #N`, or `Part of #N` when the issue
   spans several pull requests).
4. Merge into `main` with a merge commit once the owner approves.

- One pull request per task.
- Never push directly to `main`. GitHub does not block it yet: branch protection is added
  once CI exists (STP 7.2).
- Merging into `main` does not deploy from GitHub. See CI and deploy. Delete the branch
  after the merge.

## Rules

- Do not write implementation code before the SDD is confirmed.
- Implementation is test-driven. Commit in this order: `test:` (failing), `feat:`,
  `refactor:`. No implementation commit without tests.
- Test names start with the requirement IDs they cover, in English
  (`FR-171 collectErrors reports both file paths for a duplicate slug`).
- Pull request bodies cite the requirement IDs they touch.
- Tests make no external calls and need no secrets. They use the fixture content in
  `tests/fixtures/content/` (STP 1.2).
- App code never imports from `spikes/`.

## Commit messages

Merge commits keep every commit of a branch, so these rules apply to each commit and to
the pull request title.

```
<type>(<scope>): <summary>
```

- `type` is one of: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`, `ci`
- `scope` is one of: `spmp`, `srs`, `sdd`, `stp`, `sip`, `spikes`, `deploy`, `windows`, `routing`, `shell`, `scene`, `i18n`, `maintenance`. `deploy` covers
  `Dockerfile`, `deploy/` (the build Job scripts, `deploy/build.sh`, `cloudflare.yaml`),
  `scripts/check-contract.ts`, `scripts/check-edge.ts` and
  their tests in `tests/deploy/` and `tests/unit/deploy/`. `maintenance` covers `src/maintenance/`, `scripts/build-maintenance.ts` and
  `tests/unit/maintenance/`. `windows` covers `src/windows/` and its tests in
  `tests/unit/windows/` and `tests/components/windows/`. `routing` covers `src/redirects/`,
  `src/seo/`, `src/proxy.ts`, `tests/fixtures/legacy/` and their tests in `tests/unit/routing/`. `shell`, `scene` and `i18n` cover `src/<scope>/` and the tests of the same name. Omit the scope for root files, `.github/`, `docs/images/`
  or changes touching several. A pull request that adds a new code folder or workflow adds
  its scope here.
- `summary`: English, imperative verb, lowercase, no trailing period, 50 characters or fewer.
- Body is optional. Use it only to explain why.

```
docs(spmp): update the schedule
docs(srs): add the failover requirement
docs(sdd): record the replica spike results
docs(stp): add the failover rehearsal
docs(sip): add the DNS switch steps
chore(spikes): update window route dependencies
ci: add the pull request checks
```

## CI and deploy

- `docs-sync` ([docs-sync.yml](.github/workflows/docs-sync.yml)): on a push to `main` that
  touches `docs/specs/`, `docs/images/` or `.github/google-docs.json`, and on manual
  dispatch.
- `ci` ([ci.yml](.github/workflows/ci.yml)), STP section 7: on every pull request and every
  push to `main`, with fixture content and no secrets. Its jobs today are `static`, `unit`,
  `build`, `e2e` (screen and end-to-end tests on chromium, firefox and webkit) and `image`
  (builds the `Dockerfile` with `docker buildx`, no push, and runs the container tests).
  `ads`, `lighthouse` and `contract` (checks out seren-infra and runs
  `scripts/check-contract.ts` against SDD 10) are added with their first test.
- `main` has no branch protection yet. Once `ci.yml` is on `main`, the required checks
  become `static`, `unit`, `build`, `e2e`, `ads`, `image` and `contract`; `contract` only
  after seren-infra has `projects/kibotos-blog/`. `lighthouse` stays optional.
- GitHub Actions never deploys. A build Job inside the cluster builds the image and
  pushes it to GHCR, and Argo CD in seren-infra rolls it out (SDD 4.9). Code merged to
  `main` is picked up within 5 minutes; commits that only touch `docs/`, `spikes/` or
  `*.md` keep the image tag and change nothing. New posts go out when the operator runs
  `deploy/build.sh`.
- A pull request that changes an SDD 10 value is paired with a seren-infra pull request.
  Merge the seren-infra one first, or `contract` fails (SIP 2.6).

## Documentation

- The Markdown in `docs/specs/` is the source of truth: one folder per document, one file
  per numbered section. Start from [docs/specs/README.md](docs/specs/README.md).
- Requirement IDs are never renumbered or reused. A dropped requirement stays with
  "(삭제, date, reason)".
- A later change keeps the old wording next to the new one, with its date.
- `docs-sync` builds each stage document with
  [build-docs.mjs](.github/scripts/build-docs.mjs) and overwrites its Google Doc (IDs in
  [google-docs.json](.github/google-docs.json)). Never edit those Google Docs.

## Language

- Code, comments, commit messages, issue and pull request titles and bodies, config files,
  `README.md` and this file are in English.
- Stage documents in `docs/specs/` are in Korean.

## Do not commit

This is a public repository.

- Secrets, tokens, keys, `.env` files. When `.env.example` exists, add the key of every new
  environment variable to it, without the value.
- Internal host names, private addresses, account IDs and operator runbooks.
- Post content: mdx, post images, glossary files. Tests use fixture content.
- Dependencies and build output: `node_modules/`, `.next/`.
