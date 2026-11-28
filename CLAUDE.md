# kibotos-blog

kibotos.dev blog, rebuilt without a starter and self-hosted on a home server. Stage documents live in `docs/specs/` (project-docs layout). Read `docs/specs/README.md` first, then only the files you need; find a requirement with `grep -rn "FR-12" docs/specs`.

| Document | Folder | Google Docs |
| --- | --- | --- |
| Project plan (SPMP) | `docs/specs/spmp/` | not created yet |
| Requirements (SRS) | `docs/specs/srs/` | not created yet |
| Design (SDD) | `docs/specs/sdd/` | not created yet |
| Test plan (STP) | `docs/specs/stp/` | not created yet |

Drive folder: `projects-docs/kibotos-blog`.

- No implementation code before the SDD is confirmed. The SDD was written on 2026-11-29 and is waiting for the owner's confirmation.
- Spike code lives in `spikes/<name>/` (SDD section 3). App code never imports from it.
- Post content (mdx, images, glossary) is not in this repo; it lives in the server content folder. Tests use fixture content.
- Public repo: no internal host names, addresses, tokens or operator runbooks in commits.
