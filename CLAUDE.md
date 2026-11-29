# kibotos-blog

kibotos.dev blog, rebuilt without a starter and self-hosted on a home server. Stage documents live in `docs/specs/` (project-docs layout). Read `docs/specs/README.md` first, then only the files you need; find a requirement with `grep -rn "FR-12" docs/specs`.

| Document | Folder | Google Docs |
| --- | --- | --- |
| Project plan (SPMP) | `docs/specs/spmp/` | [Docs](https://docs.google.com/document/d/1m9eR4DhTkcXC1gjzsPs-suaxfHR0Sb60t4S62uwZ-is/edit) |
| Requirements (SRS) | `docs/specs/srs/` | [Docs](https://docs.google.com/document/d/1D5EEoFr6ZUjY8jRJk0_8EtbeXLbSW8P_okpRbuqF598/edit) |
| Design (SDD) | `docs/specs/sdd/` | [Docs](https://docs.google.com/document/d/1CYnQbXI76uFgWS78zEQe4WORBfv0TXeOI2Ect4DWRdk/edit) |
| Test plan (STP) | `docs/specs/stp/` | [Docs](https://docs.google.com/document/d/1I7U5xtAFeGdcPRjb9XBt7a6Dtrs7OIq6B3KqWQfnKGU/edit) |
| Installation plan (SIP) | `docs/specs/sip/` | [Docs](https://docs.google.com/document/d/1r9tPsLscWNZ7CCRKhlawuGNTiRt9_s6_bfpEFPW1_YA/edit) |

Drive folder: `projects-docs/kibotos-blog`.

- No implementation code before the SDD is confirmed. The SDD was written on 2026-11-29 and is waiting for the owner's confirmation.
- Spike code lives in `spikes/<name>/` (SDD section 3). App code never imports from it.
- Post content (mdx, images, glossary) is not in this repo; it lives in the server content folder. Tests use fixture content.
- Public repo: no internal host names, addresses, tokens or operator runbooks in commits.
