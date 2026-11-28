# Spike: window routes

**Question.** In the Next.js App Router, can a post be a statically generated page with its own URL and also open as a window over the home screen through an intercepting route, when the app runs as `next build` + `next start` on our own server (no Vercel)? Does the first HTML of a post URL hold the body?

**Answer.** Yes. 38 of 38 checks pass on Next.js 16.4.6 (2026-11-29). Both the full post page and its intercepted version are prerendered at build time, the post URL returns the whole body in the first HTML (readable with JavaScript off), and opening a post from home changes the URL without a document request.

The spike also found five things the design has to follow:

1. The parallel slot (`@modal`) is a live router boundary. Keeping the slot node around does not keep the old route: it re-renders with the newest one. To keep several post windows open, the intercepted page hands its server-rendered body to a client-side window store (`RouteWindow` → `WindowHost`), one entry per pathname.
2. Next's own trailing-slash redirect runs before `proxy.ts`, so an old URL that lacks both the locale prefix and the slash would take two hops. With `skipTrailingSlashRedirect: true`, `proxy.ts` fixes both in one 308. The `Location` must be built from a plain `URL`; `NextURL` drops the trailing slash when the request had none.
3. `redirects()` in `next.config` (the old blog's format) still answers both the slash and the no-slash form of a source in one 308 with `skipTrailingSlashRedirect` on.
4. A window with no server content can own a path, not just a query: `history.pushState` to `/kr/glossary/` updates `usePathname()` with no request of any kind, back and forward included, and the same URL is a real static page for direct entry.
5. Reading content from a folder given by an environment variable makes Turbopack warn that the whole project is traced. The `path.resolve` call needs the `/*turbopackIgnore: true*/` comment.

## What is here

| Path | What it is |
| --- | --- |
| `app/[locale]/layout.tsx` | Shell: top bar, `children`, the `@modal` slot inside `WindowHost`, taskbar |
| `app/[locale]/page.tsx` | Home with links to the posts |
| `app/[locale]/blog/[parent]/[category]/[slug]/page.tsx` | Full post page (direct entry), `generateStaticParams`, `dynamicParams = false` |
| `app/[locale]/@modal/(.)blog/[parent]/[category]/[slug]/page.tsx` | Intercepted post (opened from inside the shell) |
| `app/[locale]/glossary/page.tsx` | Direct-entry page for a window that is client state inside the shell |
| `components/WindowHost.tsx` | Client window store, `RouteWindow`, and the `pushState` button for the glossary window |
| `lib/content.ts` | Reads `.mdx` from `CONTENT_DIR` (default `fixtures/content`) and compiles it with `@mdx-js/mdx` `evaluate`, no contentlayer |
| `next.config.mjs` | `trailingSlash`, `skipTrailingSlashRedirect`, two sample `redirects()` rules in the old blog's format |
| `proxy.ts` | `/` → `/kr/` or `/en/` by `Accept-Language` (307); locale prefix and trailing slash in one 308 |
| `scripts/check.mjs` | Starts `next start` on port 3210 and runs the checks |

## Run

Needs Node.js 22 or later and an installed Chrome or Edge (Playwright drives it through `playwright-core`, no browser download).

```
npm install
npm run build
npm run check
```

`npm run check` prints one line per check and the pass count, and exits non-zero when any check fails. Rerun it when `next`, `react` or `@mdx-js/mdx` is upgraded.

## Checks

| # | Check | Result |
| --- | --- | --- |
| 1 | Post page is prerendered (SSG) | pass |
| 2 | Intercepted post route is prerendered (SSG) | pass |
| 3 | Post URL returns 200 | pass |
| 4 | First HTML holds the last paragraph | pass |
| 5 | First HTML holds the shell | pass |
| 6 | Prerendered page sends a shared-cache Cache-Control | pass |
| 7 | No Set-Cookie header | pass |
| 8 | URL without trailing slash redirects once (308) | pass |
| 9 | Unknown slug returns 404 | pass |
| 10 | / with ko-KR redirects 307 to /kr/ | pass |
| 11 | / with en-US redirects 307 to /en/ | pass |
| 12 | / without Accept-Language redirects 307 to /en/ | pass |
| 13 | Path without locale redirects 308 to /kr/... | pass |
| 14 | Path without locale and without slash still redirects once | pass |
| 15 | Config redirect /blog/old-post goes to the post in one 308 | pass |
| 16 | Config redirect /blog/old-post/ goes to the post in one 308 | pass |
| 17 | Config redirect /kr/blog/git/post-a goes to the post in one 308 | pass |
| 18 | Config redirect /kr/blog/git/post-a/ goes to the post in one 308 | pass |
| 19 | An RSC request without the _rsc query is redirected to a URL that has it | pass |
| 20 | Body is readable with JavaScript off | pass |
| 21 | Opening a post from home changes the URL to the post URL | pass |
| 22 | No document request while opening the window | pass |
| 23 | Same document, shell state kept | pass |
| 24 | Home stays mounted behind the window | pass |
| 25 | Window content is the intercepted route, not the full page | pass |
| 26 | A second window opens and the first one stays | pass |
| 27 | URL follows the newest window | pass |
| 28 | Back returns to the previous window URL | pass |
| 29 | Back to home leaves no active route window and no reload | pass |
| 30 | Every RSC request the browser sent has its own _rsc query, so a URL-keyed CDN cache cannot mix it with HTML | pass |
| 31 | Direct entry renders the full page inside the shell | pass |
| 32 | From a directly entered post, another post opens as a window and the entered page stays | pass |
| 33 | PushState to a tool window URL updates the pathname the shell sees | pass |
| 34 | No request of any kind while the tool window opens | pass |
| 35 | Home stays mounted under the tool window | pass |
| 36 | Back closes the tool window with no request and no reload | pass |
| 37 | Forward reopens it, still with no request | pass |
| 38 | The tool window URL is also a real page for direct entry (200) | pass |

Click to body visible was 49, 77 and 79 ms in three runs on localhost with the link prefetched. That is not a measurement of NFR-2 (no CDN, two tiny posts); it only shows the path has no built-in delay.

## Not covered

- The Cloudflare side (Tunnel, edge cache, redirect at the edge): see `docs/specs/sdd/3-spikes.md`.
- Real content size: the fixture has four posts.
