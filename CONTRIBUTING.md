# Contributing

## Where a change goes

| Change | Goes to |
| --- | --- |
| Scope, schedule, cost, risk | `docs/specs/spmp/` (decision in `8-decisions.md`) |
| Requirement (`DR`, `FR`, `NFR`, `UC`) | `docs/specs/srs/` (policy in `7-decisions.md`) |
| Design or technical choice | `docs/specs/sdd/` (reason in `12-rationale.md`) |
| Test, CI, rehearsal or acceptance plan | `docs/specs/stp/` |
| Installation, deploy and switch steps | `docs/specs/sip/` |
| System architecture diagram | `docs/images/system-architecture.drawio.svg` |
| Spike settling a design question | `spikes/<name>/`, result in SDD section 3 |
| Infra contract (port, env/Secret names, node label, Cloudflare rules) | SRS 3.15 and SDD 10 here + paired PR in [seren-infra](https://github.com/seren-wib/seren-infra) `projects/kibotos-blog/` (SIP 2.6) |
| Cluster, Tunnel, Gateway, backups, maintenance page | Not this repo. [seren-infra](https://github.com/seren-wib/seren-infra) owns them. |
| Post, image, glossary entry, notice | Not this repo. Lives in the content folder on a cluster node. |

## Workflow: GitHub Flow

1. Open an issue, or pick up an existing one. Trivial fixes (typo, one link, one-line doc fix) go straight to a PR.
2. Branch off `main` (`docs/...`, `feat/...`, `fix/...`).
3. Open a PR linking the issue (`Fixes #N` or `Part of #N`), one PR per task.
4. Merge into `main` with a merge commit once checks pass and the owner approves, then delete the branch.

- Never push directly to `main`. Ruleset `28353388` blocks direct pushes and non-fast-forward updates and requires `static`, `unit`, `build`, and `image` to pass.

## Rules

- Implementation is test-driven: `test:` (failing) → `feat:` → `refactor:`. No implementation commit without tests.
- Test names start with the requirement IDs they cover in English (`FR-171 collectErrors reports both file paths for a duplicate slug`).
- PR bodies cite the requirement IDs they touch.
- Tests make no external calls and need no secrets; they use `tests/fixtures/content/` (STP 1.2).
- App code never imports from `spikes/`.

## Commit messages

Merge commits keep every branch commit, so these rules apply to each commit and the PR title:

```
<type>(<scope>): <summary>
```

- `type`: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`, `ci`
- `scope`: `spmp`, `srs`, `sdd`, `stp`, `sip`, `spikes`, `deploy`, `maintenance`, `windows`, `routing`, `shell`, `scene`, `i18n`, `content`, `seo`, `posts`, `folder`, `glossary`, `search`, `rss`, `profile`, `playground`, `notices`, `info`, `privacy`, `states`, `app`. Omit for root files, `.github/`, `docs/images/`, or multi-scope changes. Add new folders here when introduced.
- `summary`: English, imperative verb, lowercase, no trailing period, <=50 chars. Body is optional (explain why).

## CI and deploy

- `docs-sync` ([docs-sync.yml](.github/workflows/docs-sync.yml)): runs on pushes to `main` touching `docs/specs/`, `docs/images/`, or `.github/google-docs.json`, and manual dispatch.
- `ci` ([ci.yml](.github/workflows/ci.yml), STP 7): runs on every PR and push to `main` with fixture content and no secrets (`static`, `unit`, `build`, `e2e` on chromium/firefox/webkit, `image`). Planned jobs `ads`, `lighthouse`, and `contract` are tracked in STP 7.
- Required checks on `main`: `static`, `unit`, `build`, `image` (ruleset `28353388`; `e2e`, `ads`, `contract` to be added per STP 7.2). `lighthouse` stays optional.
- GitHub Actions never deploys. A cluster build Job builds and pushes the image to GHCR, and Argo CD in `seren-infra` rolls it out (SDD 4.9). Code merged to `main` is picked up within 5 minutes; docs-only commits keep the tag unchanged. New posts ship via `deploy/build.sh`.
- Any PR changing an SDD 10 value must be paired with a `seren-infra` PR merged first (SIP 2.6).

## Documentation

- Markdown in `docs/specs/` is the source of truth ([docs/specs/README.md](docs/specs/README.md)). Never edit the synced Google Docs directly ([google-docs.json](.github/google-docs.json)).
- Requirement IDs are never renumbered or reused; dropped requirements stay with `(삭제, date, reason)`. Later changes keep old wording with their date.

## Language

- English: code, comments, commit messages, issues, PRs, configs, `README.md`, and this file.
- Korean: stage documents in `docs/specs/`.

## Do not commit (public repo)

- Secrets, tokens, keys, `.env` files (add new variable names to `.env.example` without values).
- Internal host names, private addresses, account IDs, or operator runbooks.
- Post content (mdx, post images, glossary files) — tests use fixtures.
- Dependencies and build output (`node_modules/`, `.next/`).
