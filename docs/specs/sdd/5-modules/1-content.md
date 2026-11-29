### 5.1 `src/content/`, `scripts/`

빌드 때만 도는 코드다. 브라우저 번들에 들어가지 않는다(`import 'server-only'`).

#### 5.1.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `Locale` | `'kr' \| 'en'` | DR-1 |
| `Frontmatter` | 글 frontmatter 여덟 값. `zod` 스키마 `frontmatterSchema`에서 뽑는다 | FR-136, FR-170 |
| `Post` | `PostMeta`에 `locale`, `tags`, `summary`, `filePath`(`CONTENT_DIR` 기준 상대 경로), `body`(mdx 원문. frontmatter 줄은 빈 줄로 남겨 오류 줄 번호가 파일 줄 번호와 같다)를 더한 것 (2026-11-30 변경. 이전에는 `locale`이 없었다. `getNeighbors(post)`가 언어를 알아야 한다 (Claude Opus 5.5 결정, 개발자 위임)) | FR-135, FR-136 |
| `PostMeta` | 목록에 쓰는 글 정보 (4.3.1) | FR-36, FR-42 |
| `Heading` | `{ id, text, depth }`. 목차용 | FR-59 |
| `GlossaryTerm` | `{ slug, term, letter, categories, ko, en }` | FR-137, DR-8 |
| `CategoryNode` | `{ key, label, count, children: { key, label, count, path }[] , path }` | FR-140, FR-3 |
| `ContentError` | `{ file, line?, message }`. 검사가 모으는 오류 하나 | FR-139, FR-170, FR-171 |
| `ContentCheckError` (2026-11-30 추가) | `Error`를 잇고 `errors: ContentError[]`를 갖는다. 이 모듈의 함수가 콘텐츠 오류로 던지는 것은 전부 이것이다 (Claude Opus 5.5 결정, 개발자 위임) | FR-139, FR-170, FR-171 |

#### 5.1.2 `posts.ts`

##### getPosts

- 시그니처: `getPosts(locale: Locale): Promise<Post[]>`
- 반환·예외: 그 언어의 발행 글 전부, 발행일 내림차순(같은 날은 slug순). `draft`는 빠진다. 검사에 걸리는 글이 있으면 `ContentError[]`를 담은 `ContentCheckError`를 던진다.
- 요구사항: FR-135, FR-136, DR-5

##### getPost

- 시그니처: `getPost(locale: Locale, parent: string, category: string, slug: string): Promise<Post | null>`
- 반환·예외: 글 하나. 없으면 `null`.
- 요구사항: FR-117

##### getNeighbors

- 시그니처: `getNeighbors(post: Post): Promise<{ prev: PostMeta | null; next: PostMeta | null }>`
- 반환·예외: 같은 카테고리 안 장 순서의 앞 글과 뒤 글.
- 요구사항: FR-71

##### toMeta

- 시그니처: `toMeta(post: Post): PostMeta`
- 반환·예외: 본문과 요약을 뗀 목록용 정보.
- 요구사항: FR-36

내부 함수:

- `_walk`: `blog/<locale>/` 아래 `.mdx` 파일 경로를 모은다
- `_parsePath`: 파일 경로에서 언어, 상위 카테고리, 카테고리, slug를 얻는다
- `_naturalCompare`: 파일 이름 자연 정렬 비교
- `_contentDir`: `CONTENT_DIR`을 읽고, 없으면 던진다
- (2026-11-30 추가) `loadPosts`: 두 언어의 발행 글과 모은 오류를 던지지 않고 돌려준다. `collectErrors`가 쓰고, 나머지는 `getPosts`를 쓴다 (Claude Opus 5.5 결정, 개발자 위임)

#### 5.1.3 `frontmatter.ts`

##### parseFrontmatter

- 시그니처: `parseFrontmatter(raw: string, file: string): { data: Frontmatter; body: string }`
- 반환·예외: 검사를 통과한 값과 본문. 필수 값이 없거나 타입이 틀리면 파일 이름과 키를 담은 `ContentError`를 `ContentCheckError`에 넣어 던진다. (2026-11-30 변경. 이전에는 `ContentError`를 던진다고 적었다. `ContentError`는 값 타입이다 (Claude Opus 5.5 결정, 개발자 위임))
- 요구사항: FR-136, FR-170

#### 5.1.4 `mdx.ts`

##### compilePost

- 시그니처: `compilePost(post: Post): Promise<{ Body: React.ComponentType; headings: Heading[]; text: string }>`
- 반환·예외: 그릴 수 있는 본문 컴포넌트, 헤딩 목록, 마크업을 뗀 글자(검색 색인용). mdx 문법 오류와 없는 용어 slug는 파일 이름을 담아 던진다.
- 요구사항: FR-57, FR-59, FR-62, FR-64, FR-65, FR-67, FR-138, FR-139, FR-157

내부 함수:

- `_plugins`: 4.7.1의 remark, rehype 플러그인 목록을 만든다
- `_remarkCodeTitle`: 코드 블록의 파일 이름을 블록 위 요소로 옮긴다
- `_rehypeWrapTables`: `table`을 스크롤 상자로 감싼다
- `_collectHeadings`: 헤딩 id와 글자를 모은다

#### 5.1.5 `remark-glossary-links.ts`

##### remarkGlossaryLinks

- 시그니처: `remarkGlossaryLinks(options: { locale: Locale; known: Map<string, string>; file: string }): Transformer`
- (2026-11-30 변경. 이전에는 `known: Set<string>`이었다. `data-letter`(4.7.5)를 붙이려면 slug마다 글자가 필요해 slug → 글자 Map으로 바꿨다. 한 파일의 없는 slug는 한 번에 모아 던진다 (Claude Opus 5.5 결정, 개발자 위임))
- 반환·예외: `glossary:<slug>` 링크를 용어 링크로 바꾸는 remark transformer. `known`에 없는 slug를 만나면 파일 이름과 slug를 담아 던진다.
- 요구사항: FR-138, FR-139

#### 5.1.6 `glossary.ts`

##### getGlossary

- 시그니처: `getGlossary(): Promise<{ terms: GlossaryTerm[]; counts: Record<string, number> }>`
- 반환·예외: 병합된 용어 전부(글자, 이름순)와 글자별 개수. 형식이 틀린 줄은 파일 이름과 줄 번호를 담아 던진다.
- 요구사항: FR-137, FR-74, FR-81

##### termSlug

- 시그니처: `termSlug(term: string): string`
- 반환·예외: 용어 이름의 slug. 옛 블로그와 같은 결과를 낸다.
- 요구사항: FR-80, DR-8

내부 함수:

- `_letterOf`: 용어의 글자 섹션(`0-9`, `a` ~ `z`)을 원본 파일 이름(`<letter>.jsonl`)에서 정한다. 이름이 틀린 파일이면 `null` (2026-11-30 변경. 이전에는 기준을 적지 않았다. 4.4.1이 원본 파일의 글자를 쓴다 (Claude Opus 5.5 결정, 개발자 위임))
- `_merge`: slug가 같은 줄을 한 항목으로 합친다

#### 5.1.7 `tree.ts`

##### getTree

- 시그니처: `getTree(locale: Locale): Promise<CategoryNode[]>`
- 반환·예외: 상위 카테고리와 그 아래 카테고리. 트리 순서, 그다음 트리에 없는 폴더(이름순). 글 수 포함. 트리 파일이 없으면 던진다.
- 요구사항: FR-140, FR-3, FR-17, FR-118

#### 5.1.8 `scripts/`

| 파일 | 명령 | 하는 일 | 요구사항 |
| --- | --- | --- | --- |
| `check-content.ts` | `npm run check:content` | 4.7.6의 검사를 전부 돌고 오류를 한 번에 찍는다 | FR-139, FR-170, FR-171 |
| `copy-images.ts` | `npm run copy-images` | 콘텐츠 폴더의 `images`를 `public/static/images`로 복사한다. 크기와 수정 시각이 같으면 건너뛴다 (2026-11-30 변경. 이전에는 `link-images.ts`로 잇는다고 적었다. 4.7.1을 따른다 (Claude Opus 5.5 결정, 개발자 위임)) | FR-66 |
| `copy-playground.ts` (2026-11-30 추가) | `npm run copy-playground` | `src/features/playground/engines.ts`의 sql.js, Pyodide 파일을 `node_modules`에서 `public/static/playground/<엔진>-<버전>/`으로 복사한다. 설치된 버전이 `ENGINES`와 다르면 실패한다. 크기와 수정 시각이 같으면 건너뛴다 (Claude Opus 5.5 결정, 2026-11-30) | NFR-10, FR-100 |
| `lib.ts` (2026-11-30 추가) | | 사이트 주소·이름·설명, XML escape, 파일 쓰기, `--out` 인자. 설명은 `src/data/`의 사이트 설정이 생길 때까지 옛 블로그 siteMetadata의 설명 문구다 (Claude Opus 5.5 결정, 개발자 위임) | FR-126, FR-123 |
| `generate.ts` | `npm run generate` | 아래 생성 함수를 차례로 부른다 | |
| `generate-data.ts` | | `posts.json`, 용어사전 파일, `shell.json` (2026-11-30 추가, 4.2.1) | FR-38, FR-76, FR-79, FR-272 |
| `generate-search-index.ts` | | `search.json` | FR-83, FR-91 |
| `generate-feeds.ts` | | 피드 파일 | FR-126 ~ FR-128, FR-166 |
| `generate-sitemap.ts` | | `sitemap.xml` | FR-123, FR-124, FR-162, FR-163 |

##### collectErrors

- 시그니처: `collectErrors(): Promise<ContentError[]>` (`check-content.ts`)
- 반환·예외: 콘텐츠 폴더 전체의 오류 목록. 던지지 않는다.
- 요구사항: FR-139, FR-170, FR-171

##### buildFeed

- 시그니처: `buildFeed(posts: Post[], options: { locale: Locale; tag?: string }): string` (`generate-feeds.ts`)
- 반환·예외: RSS 2.0 XML 문자열. `posts`가 비어도 항목 없는 channel을 낸다.
- 요구사항: FR-126, FR-127, FR-128, FR-166

##### buildSitemap

- 시그니처: `buildSitemap(posts: Record<Locale, Post[]>, trees: Record<Locale, CategoryNode[]>): string` (`generate-sitemap.ts`)
- 반환·예외: 사이트맵 XML 문자열. 같은 입력이면 같은 문자열이다.
- 요구사항: FR-123, FR-124, FR-162, FR-163

##### buildSearchIndex

- 시그니처: `buildSearchIndex(posts: Post[]): Promise<SearchIndex>` (`generate-search-index.ts`)
- 반환·예외: 그 언어의 검색 색인.
- 요구사항: FR-83, FR-91
