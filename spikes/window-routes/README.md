# Spike: window routes

**Question.** In the Next.js App Router, can a post be a statically generated page with its own URL and also open as a window over the home screen through an intercepting route, when the app runs as `next build` + `next start` on our own server (no Vercel)? Does the first HTML of a post URL hold the body?

**Answer.** Yes. 62 of 62 checks pass on Next.js 16.4.6 (first run 2026-11-29 with 38 checks; 24 checks added the same day after a design review). Both the full post page and its intercepted version are prerendered at build time, the post URL returns the whole body in the first HTML (readable with JavaScript off), and opening a post from home changes the URL without a document request.

The spike also found nine things the design has to follow:

1. The parallel slot (`@modal`) is a live router boundary. Keeping the slot node around does not keep the old route: it re-renders with the newest one. To keep several post windows open, the intercepted page hands its server-rendered body to a client-side window store (`RouteWindow` → `WindowHost`), one entry per pathname.
2. Next's own trailing-slash redirect runs before `proxy.ts`, so an old URL that lacks both the locale prefix and the slash would take two hops. With `skipTrailingSlashRedirect: true`, `proxy.ts` fixes both in one 308. The `Location` must be built from a plain `URL`; `NextURL` drops the trailing slash when the request had none.
3. `redirects()` in `next.config` (the old blog's format) still answers both the slash and the no-slash form of a source in one 308 with `skipTrailingSlashRedirect` on.
4. A window with no server content can own a path, not just a query: `history.pushState` to `/kr/glossary/` updates `usePathname()` with no request of any kind, back and forward included, and the same URL is a real static page for direct entry.
5. Reading content from a folder given by an environment variable makes Turbopack warn that the whole project is traced. The `path.resolve` call needs the `/*turbopackIgnore: true*/` comment.

Added after the design review (checks 20 to 32 and 46 to 56):

6. A nested `app/[locale]/not-found.tsx` is not used for URLs that match no route. Before the catch-all was added, `/kr/nope/`, `/kr/a/b/c/`, `/kr/blog/dev/git/nope/` and `/kr/foo.php` all returned Next's bare 404 page without the shell. A catch-all `app/[locale]/[...rest]/page.tsx` that calls `notFound()` makes all of them render the dialog inside the shell layout, still with status 404 and no cookie. The 404 HTML itself carries the dialog only in the RSC payload, so it appears after hydration (with JavaScript off it is not shown, check 56). The not-found component is also shipped in the payload of every page under `[locale]`, so it stays small.
7. Paths outside any locale that `proxy.ts` leaves alone (a dot in the path, e.g. `/foo.php`) match no layout at all. `app/global-not-found.tsx` with the experimental `globalNotFound` flag renders a 404 page for them, server-side.
8. `next start` serves files through a junction (Windows) in `public/static/images`, and `headers()` sets their `Cache-Control`. A file copied into `.next/static` from an earlier build is served with the immutable header, so old chunks can be kept across deploys without an nginx rule.
9. Category (folder) routes intercept the same way as posts. A post opened from inside a folder window becomes a second window, and back returns to the folder URL.

## What is here

| Path | What it is |
| --- | --- |
| `app/[locale]/layout.tsx` | Shell: top bar, `children`, the `@modal` slot inside `WindowHost`, taskbar |
| `app/[locale]/page.tsx` | Home with links to the posts |
| `app/[locale]/blog/[parent]/[category]/[slug]/page.tsx` | Full post page (direct entry), `generateStaticParams`, `dynamicParams = false` |
| `app/[locale]/@modal/(.)blog/[parent]/[category]/[slug]/page.tsx` | Intercepted post (opened from inside the shell) |
| `app/[locale]/blog/[parent]/[category]/page.tsx` and `@modal/(.)blog/[parent]/[category]/page.tsx` | Category page and its intercepted folder window, both via `components/FolderView.tsx` |
| `app/[locale]/not-found.tsx`, `app/[locale]/[...rest]/page.tsx` | 404 dialog inside the shell, and the catch-all that triggers it |
| `app/global-not-found.tsx` | 404 page for paths outside any locale |
| `scripts/link-images.mjs` | Links `public/static/images` to `<CONTENT_DIR>/images` before the build (`prebuild`) |
| `app/[locale]/glossary/page.tsx` | Direct-entry page for a window that is client state inside the shell |
| `components/WindowHost.tsx` | Client window store, `RouteWindow`, and the `pushState` button for the glossary window |
| `lib/content.ts` | Reads `.mdx` from `CONTENT_DIR` (default `fixtures/content`) and compiles it with `@mdx-js/mdx` `evaluate`, no contentlayer |
| `next.config.mjs` | `trailingSlash`, `skipTrailingSlashRedirect`, `globalNotFound`, two sample `redirects()` rules in the old blog's format, a `headers()` rule for images |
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
| 20 | /kr/nope/ returns 404 | pass |
| 21 | /kr/a/b/c/ returns 404 | pass |
| 22 | /kr/blog/dev/git/nope/ returns 404 | pass |
| 23 | /kr/blog/nope/ returns 404 | pass |
| 24 | /kr/foo.php returns 404 | pass |
| 25 | A path outside any locale (/foo.php) returns 404 from global-not-found with the dialog | pass |
| 26 | A normal post page does not render the error dialog | pass |
| 27 | 404 responses set no cookie | pass |
| 28 | An image under the symlinked/junctioned public/static/images returns 200 | pass |
| 29 | Headers() sets Cache-Control on that image | pass |
| 30 | A chunk copied into .next/static from an earlier release is served | pass |
| 31 | It gets the immutable Cache-Control of /_next/static | pass |
| 32 | Category URL returns 200 with links to its posts in the first HTML | pass |
| 33 | Body is readable with JavaScript off | pass |
| 34 | Opening a post from home changes the URL to the post URL | pass |
| 35 | No document request while opening the window | pass |
| 36 | Same document, shell state kept | pass |
| 37 | Home stays mounted behind the window | pass |
| 38 | Window content is the intercepted route, not the full page | pass |
| 39 | A second window opens and the first one stays | pass |
| 40 | URL follows the newest window | pass |
| 41 | Back returns to the previous window URL | pass |
| 42 | Back to home leaves no active route window and no reload | pass |
| 43 | Every RSC request the browser sent has its own _rsc query, so a URL-keyed CDN cache cannot mix it with HTML | pass |
| 44 | Direct entry renders the full page inside the shell | pass |
| 45 | From a directly entered post, another post opens as a window and the entered page stays | pass |
| 46 | Opening a category from home shows the intercepted folder window and changes the URL | pass |
| 47 | A post opened from inside the folder window opens as a window and the folder window stays | pass |
| 48 | No document request while opening the folder and the post | pass |
| 49 | Back from the post returns to the folder URL | pass |
| 50 | Direct entry to the category URL renders the folder page inside the shell | pass |
| 51 | /kr/nope/ shows the shell and the error dialog in the browser | pass |
| 52 | /kr/a/b/c/ shows the shell and the error dialog in the browser | pass |
| 53 | /kr/blog/dev/git/nope/ shows the shell and the error dialog in the browser | pass |
| 54 | /kr/blog/nope/ shows the shell and the error dialog in the browser | pass |
| 55 | /kr/foo.php shows the shell and the error dialog in the browser | pass |
| 56 | The in-shell 404 needs JavaScript: with it off, the dialog is not in the page (recorded, not a requirement) | pass |
| 57 | PushState to a tool window URL updates the pathname the shell sees | pass |
| 58 | No request of any kind while the tool window opens | pass |
| 59 | Home stays mounted under the tool window | pass |
| 60 | Back closes the tool window with no request and no reload | pass |
| 61 | Forward reopens it, still with no request | pass |
| 62 | The tool window URL is also a real page for direct entry (200) | pass |

Values the checks printed: the RSC requests in check 43 were 5 in the first run and 7 after the folder checks were added; the prerendered page header was `s-maxage=31536000`. Click to body visible was 65, 79, 49, 77, 49, 53 and 79 ms in the seven runs whose output was read on localhost with the link prefetched. That is not a measurement of NFR-2 (no CDN, two tiny posts); it only shows the path has no built-in delay.

## Not covered

- The Cloudflare side (Tunnel, edge cache, redirect at the edge): see `docs/specs/sdd/3-spikes.md`.
- Real content size: the fixture has four posts.
