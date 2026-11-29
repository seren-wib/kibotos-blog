# Assets

Source and license of every picture, font and cursor under `public/` (NFR-22). Add a row when you add such a file. The files come from the UI design [canvas](https://claude.ai/artifact/3bVaVK1f2SRLJkRmjaTwCz) (private, confirmed on 2026-11-29) unless the row says otherwise. Added on 2026-11-30.

## Pictures

| File | Size (px) | Bytes | Source | License |
| --- | --- | --- | --- | --- |
| `public/scene/day.png` | 160×90 | 19,559 | Generated with Google Gemini, then converted (see [Scene pictures](#scene-pictures)). Same bytes as the canvas file. | AI-generated. No third-party license file. Google's terms for Gemini output were not reviewed. |
| `public/scene/night.png` | 160×90 | 17,408 | Same as `day.png`. | Same as `day.png`. |
| `public/logo.png` | 794×967, transparent background | 10,671 | Drawn by the repository owner. Copied from `public/static/images/logo.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog). The canvas holds a 160×195 downscale of this file (10,327 bytes), which is not used. Source of the favicon (FR-169). | The owner's own work. No separate license; the repository [LICENSE](../LICENSE) is the only one. |

### Scene pictures

Made on 2026-11-28 in the UI design session:

1. The owner generated a day picture and a night picture with Google Gemini, from prompts that Claude wrote.
2. `ffmpeg` scaled each picture down to 160×90 (`scale=160:90:flags=area`).
3. The Gemini mark in the bottom right corner was covered with the pixels next to it (`crop=8:11:140:79`, laid over `149:79`).

The sun, the moon and the stars are not part of the pictures. The page draws them on a canvas.

## Cursors

Hand-written SVG pixel art (`viewBox` 16×16, drawn at 32×32), made for this project in the UI design session (DR-13). Same bytes as the canvas files. License: no separate license; the repository [LICENSE](../LICENSE).

| File | Size (px) | Bytes | Hotspot | Used for |
| --- | --- | --- | --- | --- |
| `public/cursors/arrow.svg` | 32×32 | 1,743 | 0 0 | Default (FR-184) |
| `public/cursors/hand.svg` | 32×32 | 1,071 | 11 0 | Links and buttons (FR-185) |
| `public/cursors/hourglass.svg` | 32×32 | 1,394 | 8 8 | Waiting for content (FR-113) |

The hotspot is not stored in the SVG file. The CSS `cursor` value sets it.

## Fonts

| File | Bytes | Source | License |
| --- | --- | --- | --- |
| `public/fonts/galmuri11-2.40.3-400.woff2` | 504,736 | npm [`galmuri`](https://github.com/quiple/galmuri) 2.40.3, `dist/Galmuri11.woff2`, renamed, content unchanged. Same bytes as the canvas file. | SIL Open Font License 1.1, Copyright (c) 2019–2025 Lee Minseo. Text in [`OFL-galmuri11.txt`](../public/fonts/OFL-galmuri11.txt). |
| `public/fonts/galmuri11-2.40.3-700.woff2` | 166,632 | Same package, `dist/Galmuri11-Bold.woff2`, renamed, content unchanged. Same bytes as the canvas file. | Same as above. |
| `public/fonts/dotgothic16-5.3.1-latin-400.woff2` | 10,508 | npm [`@fontsource/dotgothic16`](https://github.com/fontsource/font-files) 5.3.1, `files/dotgothic16-latin-400-normal.woff2`, renamed, content unchanged. Latin subset only, used for the `kibotos.dev` logo text. Not on the canvas, which loads the font from Google Fonts. | SIL Open Font License 1.1, Copyright 2020 The DotGothic16 Project Authors ([source](https://github.com/fontworks-fonts/DotGothic16)). Text in [`OFL-dotgothic16.txt`](../public/fonts/OFL-dotgothic16.txt). |

`public/fonts/OFL-galmuri11.txt` (4,360 bytes) is `dist/LICENSE.txt` from the same package. `public/fonts/OFL-dotgothic16.txt` (4,399 bytes) is `LICENSE` from the DotGothic16 package. The license asks for its text to travel with the font files.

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
