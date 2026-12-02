# Assets

Source and license of every picture, font and cursor under `public/` (NFR-22). Add a row when you add such a file. Added on 2026-11-30.

The pictures, the logo and the cursors are under the repository [LICENSE](../LICENSE) (MIT). The fonts are under the SIL Open Font License 1.1.

## Pictures

| File | Size (px) | Bytes | Source | License |
| --- | --- | --- | --- | --- |
| `public/scene/day.png` | 160×90 | 19,559 | Provided by the repository owner. | MIT |
| `public/scene/night.png` | 160×90 | 17,408 | Provided by the repository owner. | MIT |
| `public/logo.png` | 794×967, transparent background | 10,671 | Provided by the repository owner. Copied from `public/static/images/logo.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog). Source of the favicon (FR-169). | MIT |
| `public/favicon.ico` | multi-size ICO | 2,704 | Copied from `public/static/favicons/favicon.ico` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog) (FR-169). | MIT |
| `public/favicon-16x16.png` | 16×16 | 364 | Copied from `public/static/favicons/favicon-16x16.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog) (FR-169). | MIT |
| `public/favicon-32x32.png` | 32×32 | 853 | Copied from `public/static/favicons/favicon-32x32.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog) (FR-169). | MIT |
| `public/apple-touch-icon.png` | 180×180 | 7,393 | Copied from `public/static/favicons/apple-touch-icon.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog) (FR-169). | MIT |
| `public/android-chrome-96x96.png` | 96×96 | 3,318 | Copied from `public/static/favicons/android-chrome-96x96.png` of [seren-wib/vercel-blog](https://github.com/seren-wib/vercel-blog) (FR-169). | MIT |
| `public/icon-192.png` | 192×192, white background | 9,795 | Generated from `public/logo.png` for browser shortcuts and web manifest (FR-169). | MIT |
| `public/icon-512.png` | 512×512, white background | 25,768 | Generated from `public/logo.png` for browser shortcuts and web manifest (FR-169). | MIT |

## Cursors

Hand-written SVG pixel art (`viewBox` 16×16, drawn at 32×32), made for this project (DR-13). License: MIT.

| File | Size (px) | Bytes | Hotspot | Used for |
| --- | --- | --- | --- | --- |
| `public/cursors/arrow.svg` | 32×32 | 1,743 | 0 0 | Default (FR-184) |
| `public/cursors/hand.svg` | 32×32 | 1,071 | 11 0 | Links and buttons (FR-185) |
| `public/cursors/hourglass.svg` | 32×32 | 1,394 | 16 16 | Waiting for content (FR-113) |

The hotspot is not stored in the SVG file. The CSS `cursor` value sets it.

## Icons

Hand-written SVG pixel art (only `rect`, `shape-rendering="crispEdges"`, colors from `src/styles/tokens.css` and the glossary red of SDD 7.0), drawn for this repository as placeholders after the UI canvas shapes (DR-13). Added on 2026-11-30. The "AI-generated" chip robot is an inline SVG in `src/features/posts/AiChip.tsx` and has no file.

| File | Size (px) | Bytes | Source | License | Used for |
| --- | --- | --- | --- | --- | --- |
| `public/icons/latest.svg` | 64×64 (`viewBox` 32×32) | 566 | Drawn for this repository (placeholder) | MIT | Desktop icon, latest posts (FR-2) |
| `public/icons/glossary.svg` | 64×64 (`viewBox` 32×32) | 656 | Drawn for this repository (placeholder) | MIT | Desktop icon, glossary (FR-2) |
| `public/icons/playground.svg` | 64×64 (`viewBox` 32×32) | 680 | Drawn for this repository (placeholder) | MIT | Desktop icon, playground (FR-2) |
| `public/icons/profile.svg` | 64×64 (`viewBox` 32×32) | 1,499 | Drawn for this repository (placeholder) | MIT | Window title icon for the profile window. The desktop icon is the framed `logo.png` (FR-2) |
| `public/icons/folder.svg` | 64×64 (`viewBox` 32×32) | 536 | Drawn for this repository (placeholder) | MIT | Desktop icons of the 4 top categories (FR-3) |
| `public/icons/folder-large.svg` | 48×48 (`viewBox` 24×24) | 535 | Drawn for this repository (placeholder) | MIT | Folders in the categories and folder windows (FR-49) |
| `public/icons/file.svg` | 16×16 (`viewBox` 16×16) | 865 | Drawn for this repository (placeholder) | MIT | Posts in a category folder window (FR-50) |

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

Reading fonts, served from node_modules (2026-12-02, FR-289, NFR-46). Same route as KaTeX: `src/app/[locale]/layout.tsx` imports each package's `400.css` and `700.css`, and the build serves the files they name under `/_next/static/media/` (hash added to each name, content unchanged). Each `@font-face` is one `unicode-range` slice, so a browser downloads only the slices of the chosen font that the page uses. Counts and bytes are the woff2 files the two stylesheets name (the build also copies a woff twin of each), measured 2026-12-02.

| Files | Count, bytes (400 + 700) | Source | License |
| --- | --- | --- | --- |
| `noto-sans-kr-*-{400,700}-normal.woff2` | 124 + 124, 1,867,732 + 1,905,412 | npm [`@fontsource/noto-sans-kr`](https://www.npmjs.com/package/@fontsource/noto-sans-kr/v/5.3.1) 5.3.1, `files/` | SIL Open Font License 1.1. The package `LICENSE` names "Google Inc." as the holder. Text in [`OFL-noto-sans-kr.txt`](../public/fonts/OFL-noto-sans-kr.txt), a copy of the package `LICENSE`. |
| `ibm-plex-sans-kr-*-{400,700}-normal.woff2` | 94 + 94, 1,124,248 + 1,131,540 | npm [`@fontsource/ibm-plex-sans-kr`](https://www.npmjs.com/package/@fontsource/ibm-plex-sans-kr/v/5.3.0) 5.3.0, `files/` | SIL Open Font License 1.1, Copyright 2018 IBM Corp. Text in [`OFL-ibm-plex-sans-kr.txt`](../public/fonts/OFL-ibm-plex-sans-kr.txt), a copy of the package `LICENSE`. |
| `nanum-gothic-*-{400,700}-normal.woff2` | 92 + 92, 1,508,476 + 1,536,880 | npm [`@fontsource/nanum-gothic`](https://www.npmjs.com/package/@fontsource/nanum-gothic/v/5.3.0) 5.3.0, `files/` | SIL Open Font License 1.1, Copyright © 2010 NHN Corporation, designed by Sandoll Communications Inc. Text in [`OFL-nanum-gothic.txt`](../public/fonts/OFL-nanum-gothic.txt), a copy of the package `LICENSE`. |
| `nanum-myeongjo-*-{400,700}-normal.woff2` | 92 + 92, 1,847,504 + 2,003,308 | npm [`@fontsource/nanum-myeongjo`](https://www.npmjs.com/package/@fontsource/nanum-myeongjo/v/5.3.0) 5.3.0, `files/` | SIL Open Font License 1.1, Copyright © 2010 NHN Corporation, designed by FONTRIX. Text in [`OFL-nanum-myeongjo.txt`](../public/fonts/OFL-nanum-myeongjo.txt), a copy of the package `LICENSE`. |

The DotGothic16 file covers this `unicode-range` (from the package `400.css`): `U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`.

## SHA-256

| File | SHA-256 |
| --- | --- |
| `public/scene/day.png` | `c4ef88b129b0a91c96d38d46be35997dff0bbbe761830ee2a0ff3ab4bf44e169` |
| `public/scene/night.png` | `935e37527159c9c811cd998f4d2b53ed249af0e935e9b534d6733d2316fd37f0` |
| `public/logo.png` | `8e0c02b0a02fc5f52d8d7eb3fedcba58c168bb4286a346980b0099287d4520e6` |
| `public/favicon.ico` | `067a46784d36a788ac3b6c7655b4c468f1e16a1d5eeac776e08e38b2ec846ba1` |
| `public/favicon-16x16.png` | `2b8835a411b36f82c143983dbfea0be844ca61084afe3615041680ab6c12ac4a` |
| `public/favicon-32x32.png` | `6714874b707d47703b1f7295b02a12125be334547ac434381127ea0d7834350f` |
| `public/apple-touch-icon.png` | `971646be78665ff25f1a69923e9d6cef86d2e6ae83b944da0fa90e27d16fe3d3` |
| `public/android-chrome-96x96.png` | `2c4a611a0aae94adbf4a73e1530ac0194b18558aeb9c33871350de331f53d264` |
| `public/icon-192.png` | `9f555c73d9441d15e778b6f30ec896bd157e2cda04b641b56b42a8dcd8deb302` |
| `public/icon-512.png` | `1839bb83ad292e4c051deacd827bea08f343de0795fc112146083794f7cb5ef6` |
| `public/cursors/arrow.svg` | `355a3093f587e6b9551e9263e478f891639a72e46a14430f2e5444d5e196867a` |
| `public/cursors/hand.svg` | `8d314ea2f0e9d74fa9dccfbca78087fa8fb7d336e2228d5e7eb336864293e56c` |
| `public/cursors/hourglass.svg` | `b5f3cd02ab2dd998eaa5af4610e8346cf20bdf0be1e37ba542d1fad75a287af5` |
| `public/icons/latest.svg` | `2372807c7d2ff33a80199d3ec54cee0fea93230cc58a879949e11f18d8f4443e` |
| `public/icons/glossary.svg` | `b4f945b5fddcba82be95f1b14420098445dc8e26d13800e1117627c6218466c0` |
| `public/icons/playground.svg` | `af7f50fbeb0c6a43b5a38b3e34ccb2de055f4b4c21d8ce4e92048d53f9997762` |
| `public/icons/profile.svg` | `710a458954f71d454c93044cefae9d3eed8e81d321baecf0a55f15e1b587d850` |
| `public/icons/folder.svg` | `d5be110a5cc030ba922e6b18a327aef1d1de064cd1032d546287973ea6fdf6c4` |
| `public/icons/folder-large.svg` | `e3f1f6e917bf1066fc0b5e01bf93caf61c4a251073215bf3a5f83313fa0caa3d` |
| `public/icons/file.svg` | `3f6214c87375093ddc8e43338cdfbf48c331f4d9d8a95312f0956c693e19b5ca` |
| `public/fonts/galmuri11-2.40.3-400.woff2` | `f467d1b10e6b88dfa8399c9f93b38c7643e050abfe4fc15800ac0b000f5a57d6` |
| `public/fonts/galmuri11-2.40.3-700.woff2` | `8643094f395aa2dbad6bc4385cc043314801eaec2e759d549435ec8ac4f2d078` |
| `public/fonts/dotgothic16-5.3.1-latin-400.woff2` | `d29abf817463fdba7e9e87fc954cfa2b60ea6534e8a79c46e858a0dc5aa6a6f6` |
