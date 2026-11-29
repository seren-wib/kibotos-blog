# Assets

Source and license of every picture, font and cursor under `public/` (NFR-22). Add a row when you add such a file. Added on 2026-11-30.

The pictures, the logo and the cursors are under the repository [LICENSE](../LICENSE) (MIT). The fonts are under the SIL Open Font License 1.1.

## Pictures

| File | Size (px) | Bytes | Source | License |
| --- | --- | --- | --- | --- |
| `public/scene/day.png` | 160×90 | 19,559 | Provided by the repository owner. | MIT |
| `public/scene/night.png` | 160×90 | 17,408 | Provided by the repository owner. | MIT |
| `public/logo.png` | 794×967, transparent background | 10,671 | Provided by the repository owner. Copied from `public/static/images/logo.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog). Source of the favicon (FR-169). | MIT |

## Cursors

Hand-written SVG pixel art (`viewBox` 16×16, drawn at 32×32), made for this project (DR-13). License: MIT.

| File | Size (px) | Bytes | Hotspot | Used for |
| --- | --- | --- | --- | --- |
| `public/cursors/arrow.svg` | 32×32 | 1,743 | 0 0 | Default (FR-184) |
| `public/cursors/hand.svg` | 32×32 | 1,071 | 11 0 | Links and buttons (FR-185) |
| `public/cursors/hourglass.svg` | 32×32 | 1,394 | 16 16 | Waiting for content (FR-113) |

The hotspot is not stored in the SVG file. The CSS `cursor` value sets it.

## Fonts

| File | Bytes | Source | License |
| --- | --- | --- | --- |
| `public/fonts/galmuri11-2.40.3-400.woff2` | 504,736 | npm [`galmuri`](https://www.npmjs.com/package/galmuri/v/2.40.3) 2.40.3, `dist/Galmuri11.woff2`, renamed, content unchanged. | SIL Open Font License 1.1, Copyright (c) 2019–2025 Lee Minseo. Text in [`OFL-galmuri11.txt`](../public/fonts/OFL-galmuri11.txt). |
| `public/fonts/galmuri11-2.40.3-700.woff2` | 166,632 | Same package, `dist/Galmuri11-Bold.woff2`, renamed, content unchanged. | Same as above. |
| `public/fonts/dotgothic16-5.3.1-latin-400.woff2` | 10,508 | npm [`@fontsource/dotgothic16`](https://www.npmjs.com/package/@fontsource/dotgothic16/v/5.3.1) 5.3.1, `files/dotgothic16-latin-400-normal.woff2`, renamed, content unchanged. Latin subset only, used for the `kibotos.dev` logo text. | SIL Open Font License 1.1, Copyright 2020 The DotGothic16 Project Authors ([source](https://github.com/fontworks-fonts/DotGothic16)). Text in [`OFL-dotgothic16.txt`](../public/fonts/OFL-dotgothic16.txt). |

`public/fonts/OFL-galmuri11.txt` (4,360 bytes) is `dist/LICENSE.txt` from the same package. `public/fonts/OFL-dotgothic16.txt` (4,399 bytes) is `LICENSE` from the DotGothic16 package. The license asks for its text to travel with the font files.

Third-party, served from node_modules: the KaTeX math fonts (FR-64). They are not copied under `public/`. `src/features/post/PostView.tsx` imports `katex/dist/katex.min.css` and the build serves the fonts that stylesheet names under `/_next/static/media/`.

| Files | Count, bytes | Source | License |
| --- | --- | --- | --- |
| `KaTeX_*.woff2`, `KaTeX_*.woff`, `KaTeX_*.ttf` | 20 each, 259,792 + 303,116 + 513,664 | npm [`katex`](https://www.npmjs.com/package/katex/v/0.16.47) 0.16.47, `dist/fonts/`, content unchanged (the build adds a hash to each name). | MIT, Copyright (c) 2013-2020 Khan Academy and other contributors. The package has one `LICENSE` for code and fonts and no separate font license (checked 2026-11-30). Text in [`MIT-katex.txt`](../public/fonts/MIT-katex.txt) (1,107 bytes), a copy of the package `LICENSE`, so the notice is served with the fonts. |

The DotGothic16 file covers this `unicode-range` (from the package `400.css`): `U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`.

## SHA-256

| File | SHA-256 |
| --- | --- |
| `public/scene/day.png` | `c4ef88b129b0a91c96d38d46be35997dff0bbbe761830ee2a0ff3ab4bf44e169` |
| `public/scene/night.png` | `935e37527159c9c811cd998f4d2b53ed249af0e935e9b534d6733d2316fd37f0` |
| `public/logo.png` | `8e0c02b0a02fc5f52d8d7eb3fedcba58c168bb4286a346980b0099287d4520e6` |
| `public/cursors/arrow.svg` | `355a3093f587e6b9551e9263e478f891639a72e46a14430f2e5444d5e196867a` |
| `public/cursors/hand.svg` | `8d314ea2f0e9d74fa9dccfbca78087fa8fb7d336e2228d5e7eb336864293e56c` |
| `public/cursors/hourglass.svg` | `b5f3cd02ab2dd998eaa5af4610e8346cf20bdf0be1e37ba542d1fad75a287af5` |
| `public/fonts/galmuri11-2.40.3-400.woff2` | `f467d1b10e6b88dfa8399c9f93b38c7643e050abfe4fc15800ac0b000f5a57d6` |
| `public/fonts/galmuri11-2.40.3-700.woff2` | `8643094f395aa2dbad6bc4385cc043314801eaec2e759d549435ec8ac4f2d078` |
| `public/fonts/dotgothic16-5.3.1-latin-400.woff2` | `d29abf817463fdba7e9e87fc954cfa2b60ea6534e8a79c46e858a0dc5aa6a6f6` |
