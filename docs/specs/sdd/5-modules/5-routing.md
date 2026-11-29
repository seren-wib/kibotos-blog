### 5.5 `src/app/`, `src/seo/`, `src/redirects/`, `src/proxy.ts`

#### 5.5.1 페이지

전부 `generateStaticParams`를 갖고 `dynamicParams = false`다. "가로챈 route"는 `@window/(.)blog/` 아래 같은 이름의 파일이다. 글 주소의 두 페이지는 `src/features/post/route.ts`의 `postStaticParams`, `postOf`를 같이 쓴다 (2026-11-30 추가).

| 파일 (`src/app/[locale]/` 아래) | 주소 | 그리는 것 | 요구사항 |
| --- | --- | --- | --- |
| `layout.tsx` | 전부 | 셸 | FR-1, FR-8 |
| `page.tsx` | `/<locale>/` | 아무것도 그리지 않는다. 기본 창 세 개는 창 관리자의 첫 상태가 연다 | FR-29 |
| `blog/[parent]/page.tsx` + 가로챈 route | `/<locale>/blog/<parent>/` | `RouteWindow` 안의 `FolderView` | FR-118, FR-120 |
| `blog/[parent]/[category]/page.tsx` + 가로챈 route | `/<locale>/blog/<parent>/<category>/` | `RouteWindow` 안의 `FolderView` | FR-118, FR-120 |
| `blog/[parent]/[category]/[slug]/page.tsx` + 가로챈 route | 글 주소 | `RouteWindow` 안의 `PostView` | FR-117, FR-119 |
| `posts/page.tsx`, `glossary/page.tsx`, `about/page.tsx`, `rss/page.tsx`, `search/page.tsx` | client 창 주소 | `ClientWindowRoute` | FR-101, FR-152, FR-160 |
| `playground/[[...lang]]/page.tsx` | `/<locale>/playground/`, `/<locale>/playground/<lang>/` | `ClientWindowRoute` | FR-158, FR-159 |
| `[...rest]/page.tsx` | `/<locale>/` 아래 어느 route에도 안 맞는 주소 | `notFound()`를 부른다 (2026-11-29 추가) | FR-114 |
| `not-found.tsx` | `notFound()`가 불린 주소 | 404 응답. 창 관리자가 오류 대화상자를 연다 | FR-114 |
| `src/app/global-not-found.tsx` (`[locale]` 밖) | 어느 layout에도 안 맞는 주소(점이 든 경로) | 셸 없는 오류 대화상자 (2026-11-29 추가) | FR-114 |
| `@window/default.tsx` | | `null` | |

#### 5.5.2 `src/seo/metadata.ts`

##### pageMetadata

- 시그니처: `pageMetadata(input: { kind: 'home' | 'parent' | 'category' | 'post' | 'tool' | 'search'; locale: Locale; path: string; title: string; description: string; hasTranslation: boolean }): Metadata`
- 반환·예외: Next.js `Metadata`. title, description, canonical, hreflang, Open Graph, RSS autodiscovery, 검색 결과의 `noindex`.
- 요구사항: FR-121, FR-122, FR-133, FR-134, FR-168

##### absoluteUrl

- 시그니처: `absoluteUrl(path: string): string`
- 반환·예외: `SITE_URL`을 붙인 절대 주소.
- 요구사항: FR-121

#### 5.5.3 `src/seo/jsonld.ts`

##### blogPostingJsonLd

- 시그니처: `blogPostingJsonLd(post: Post): Record<string, unknown>`
- 반환·예외: `BlogPosting` 객체. 제목, 발행일, 수정일, 주소, 언어.
- 요구사항: FR-167

#### 5.5.4 `src/redirects/legacy.ts`

##### legacyRedirects

- 시그니처: `legacyRedirects(): { source: string; destination: string; permanent: true }[]`
- 반환·예외: 옛 주소 규칙 전부. 목적지는 전부 끝 `/`로 끝나고 다른 규칙의 source에 걸리지 않는다.
- 요구사항: FR-130, FR-131, FR-165

내부 값: 옛 블로그에서 옮긴 표 `movedCategories`, `categoriesTurnedParents`, `movedPosts`, `renamedPosts`, `replacedPosts`, `termPosts`.

#### 5.5.5 `src/proxy.ts`

##### proxy

- 시그니처: `proxy(request: NextRequest): NextResponse`
- 반환·예외: `/`면 언어에 맞춘 307, 언어 접두사나 끝 슬래시가 없으면 둘을 고친 주소로 308, 그 밖은 통과.
- 요구사항: FR-129, FR-164

##### normalizePath

- 시그니처: `normalizePath(pathname: string): string`
- 반환·예외: 언어 접두사가 없으면 `/kr`을 붙이고 끝 슬래시가 없으면 붙인 주소. 고칠 것이 없으면 받은 값 그대로. 순수 함수라서 단위 테스트가 이 함수를 본다.
- 요구사항: FR-164

#### 5.5.6 `next.config.ts`

##### responseHeaders

- 시그니처: `responseHeaders(): { source: string; headers: { key: string; value: string }[] }[]` (`src/seo/headers.ts`)
- 반환·예외: 보안 헤더(9절)와 4.9.3의 `Cache-Control` 표.
- 요구사항: NFR-4, NFR-10, NFR-29

##### contentSecurityPolicy

- 시그니처: `contentSecurityPolicy(): string` (`src/seo/headers.ts`)
- 반환·예외: CSP 헤더 값. 허용 출처는 9절의 표에서 만든다.
- 요구사항: NFR-10
