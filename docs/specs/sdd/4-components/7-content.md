### 4.7 콘텐츠 파이프라인 (FR-135 ~ FR-140, FR-170 ~ FR-171)

| 항목 | 내용 |
| --- | --- |
| 책임 | 콘텐츠 폴더에서 글, 용어사전, 카테고리 트리를 읽고 검사한다. mdx를 컴파일한다. 빌드 전에 정적 데이터 파일, 피드, 사이트맵을 만든다 |
| 제공 인터페이스 | 빌드 때만 쓰는 함수(`getPosts`, `getPost`, `compilePost`, `getGlossary`, `getTree`)와 명령 `npm run check:content`, `npm run generate`. FR-135 ~ FR-140, FR-170, FR-171. 사용사례: UC-9 |
| 의존 | 없음 (다른 부품이 이 부품에 의존한다) |
| 구현 모듈 | `src/content/posts.ts`, `frontmatter.ts`, `mdx.ts`, `glossary.ts`, `tree.ts`, `remark-glossary-links.ts`, `scripts/check-content.ts`, `scripts/generate.ts`, `scripts/copy-images.ts` (2026-11-30 변경. 이전에는 `link-images.ts`) |

#### 4.7.1 구성

contentlayer 같은 콘텐츠 계층을 두지 않는다. Node.js의 `fs`로 파일을 읽고, frontmatter는 `gray-matter`로 떼고 `zod` 스키마로 검사하고, 본문은 `@mdx-js/mdx`의 `evaluate`로 컴파일한다 (3.1에서 확인).

빌드 순서는 다음과 같다. 앞 단계가 실패하면 뒤 단계를 돌지 않는다.

```
npm run build
  1. check:content   # 4.7.6. 실패하면 0이 아닌 코드로 끝난다
  2. copy-images     # <CONTENT_DIR>/images -> public/static/images (실제 파일 복사)
  3. copy-playground # node_modules의 sql.js, Pyodide 핵심 파일 -> public/static/playground/<엔진>-<버전>/ (4.6.4)
  4. generate        # public/data/**, public/feed.xml, public/en/feed.xml, public/tags/**, public/en/tags/**, public/sitemap.xml, public/og/**
  5. next build      # 페이지 prerender. 같은 src/content 함수를 쓴다
```

(2026-11-30 변경. 3단계 copy-playground를 더했다 (Claude Opus 5.5 결정, 2026-11-30))

`CONTENT_DIR`이 없으면 1단계에서 실패한다. 테스트와 CI는 `CONTENT_DIR=tests/fixtures/content`를 명시해서 돈다 (NFR-25). 기본값을 fixture로 두지 않는 이유는 빌드 Job에서 환경 변수가 빠졌을 때 fixture로 빌드된 사이트가 나가는 일을 막기 위해서다. (2026-11-30 변경. 이전에는 "서버에서")

(2026-11-30 변경) 2단계는 콘텐츠 폴더의 `images/`를 `public/static/images`로 복사한다. 이전에는 symlink(Windows는 junction)로 이었다. 빌드 결과를 container image에 넣으므로 symlink면 image 안에서 콘텐츠 폴더가 없어 끊긴다. 로컬과 CI도 같은 복사를 해서 빌드 방식이 하나다. 복사는 파일 크기와 수정 시각이 같으면 건너뛴다 (12.1).

mdx 플러그인은 옛 블로그의 목록을 옮긴다. 옛 글이 같은 모양으로 나와야 하기 때문이다.

| 단계 | 플러그인 | 하는 일 |
| --- | --- | --- |
| remark | `remark-gfm` | 표, 취소선, 각주 |
| remark | `remark-math` | `$...$`, `$$...$$` (FR-64) |
| remark | `remark-github-blockquote-alert` | `> [!NOTE]` 형식 |
| remark | 코드 제목 (직접 구현) | ` ```js:app.js `의 파일 이름을 블록 위 요소로 (FR-157) |
| remark | `remark-glossary-links` (직접 구현) | 4.7.5 |
| rehype | `rehype-slug` | 헤딩 id (FR-59) |
| rehype | `rehype-katex` | KaTeX 마크업 (FR-64) |
| rehype | `rehype-prism-plus` | 구문 강조 (FR-62) |
| rehype | 표 감싸기 (직접 구현) | `table`을 가로 스크롤 상자로 (FR-65) |
| rehype | (2026-11-29 같은 날 뺌) `rehypeAdSlot` | 넣지 않는다. 본문 안 광고(FR-227)를 없앴다 |

옛 블로그가 `pliny`에서 가져다 쓰던 것(`remarkCodeTitles`, `remarkImgToJsx`, `remarkExtractFrontmatter`) 중 코드 제목만 직접 구현하고 나머지는 쓰지 않는다. 이미지는 `next/image`로 바꾸지 않고 `<img>` 그대로 낸다 (FR-66).

#### 4.7.2 글 읽기 (FR-135, FR-136)

- 경로: `getPosts(locale)`.
- 입력: `<CONTENT_DIR>/blog/<locale>/<parent>/<category>/<file>.mdx`.
- 처리: 경로에서 언어, 상위 카테고리, 카테고리, slug(파일 이름에서 `.mdx`를 뗀 것)를 얻는다 (FR-135). frontmatter에서 `title`, `date`, `tags`, `summary`, `draft`, `lastmod`, `level`, `aiGenerated`를 읽는다 (FR-136). `draft: true`인 글은 결과에서 뺀다 (DR-5). 같은 카테고리 안에서 파일 이름 자연 정렬로 `order`를 매긴다. 다른 언어에 같은 slug의 글이 있으면 `hasTranslation: true`다.
- 응답: `Post[]`. 한 빌드 안에서는 결과를 메모리에 둔다(`React.cache`와 모듈 수준 Map).
- 오류: 4.7.6.

자연 정렬은 `Intl.Collator('en', { numeric: true })`로 한다. `ch2`가 `ch10`보다 앞에 온다 (FR-46).

#### 4.7.3 용어사전 읽기 (FR-137, FR-81)

- 경로: `getGlossary()`.
- 입력: `<CONTENT_DIR>/glossary/<letter>.jsonl`. 한 줄이 `{ "term", "categories", "ko", "en" }`다.
- 처리: 모든 파일의 줄을 읽어 slug를 만든다. slug가 같은 줄(대소문자만 다른 용어)은 한 항목으로 합친다. 먼저 나온 줄의 `term`, `ko`, `en`을 쓰고 `categories`는 합집합이다 (FR-81, DR-8).
- 응답: `GlossaryTerm[]`과 글자별 개수. 용어마다 글자(`letter`)는 그 줄이 있던 원본 파일의 글자다 (4.4.1).
- 오류: JSON이 아닌 줄, `term`이 없는 줄은 파일 이름과 줄 번호와 함께 실패한다.

#### 4.7.4 카테고리 트리 읽기 (FR-140)

- 경로: `getTree(locale)`.
- 입력: `<CONTENT_DIR>/category-tree.json`, 글 목록.
- 처리: 트리 파일에서 상위 카테고리의 언어별 이름, 그 아래 카테고리의 순서, 카테고리 표시 이름을 읽는다. 글 폴더에는 있는데 트리에 없는 상위나 카테고리는 트리 뒤에 폴더 이름 그대로, 이름순으로 붙인다. 카테고리마다 발행 글 수를 센다.
- 응답: `CategoryNode[]`. 트리에 있는 카테고리는 글이 0편이어도 들어간다 (FR-118).
- 오류: 트리 파일이 없거나 JSON이 아니면 실패한다.

#### 4.7.5 용어 링크 (FR-138, FR-139)

- 경로: mdx 컴파일 중 remark 단계.
- 입력: `[Term](glossary:<slug>)` 링크, 글의 언어, 용어사전의 slug 집합.
- 처리: 링크의 주소를 `/<locale>/glossary/#<slug>`로 바꾸고 `class="gl"`, `data-term="<slug>"`, `data-letter="<그 용어의 글자>"`를 붙인다 (FR-138).
- 응답: 바뀐 링크.
- 오류: slug가 용어사전에 없으면 파일 이름과 slug를 담아 던진다. 빌드가 실패한다 (FR-139).

#### 4.7.6 콘텐츠 검사 (FR-170, FR-171, FR-139)

- 경로: `npm run check:content`. 빌드의 첫 단계이고, 그래서 빌드 Job(4.9.2의 4단계)에서도 가장 먼저 돈다. (2026-11-30 변경. 이전에는 "배포 명령의 첫 단계다")
- 입력: 콘텐츠 폴더 전체.
- 처리: 아래를 전부 모은 뒤 한 번에 출력한다. 첫 오류에서 멈추지 않는다. 글쓴이가 한 번에 다 고칠 수 있게 하기 위해서다.

| 검사 | 출력 | FR |
| --- | --- | --- |
| frontmatter 필수 값(`title`, `date`)과 타입 | 파일 이름, 빠진 키 | FR-170 |
| 같은 언어 안 slug 중복 | 두 파일 경로 | FR-171 |
| 용어 링크의 slug가 용어사전에 있는지 | 파일 이름, slug | FR-139 |
| 용어사전 줄 형식 | 파일 이름, 줄 번호 | FR-137 |
| `level`이 1, 2, 3 중 하나인지 | 파일 이름, 값 | DR-7 |
| 본문의 사이트 안 링크(`/kr/...`, `/en/...`)가 빌드될 주소나 옛 주소 redirect의 source인지 (2026-11-29 추가) | 파일 이름, 링크 | NFR-20 |
| 본문의 이미지 참조 `/static/images/...`가 콘텐츠 폴더 `images/`에 있는지 (2026-11-29 추가) | 파일 이름, 경로 | FR-66, NFR-20 |
| 공지 frontmatter의 필수 값(`title`, `date`, `type`), `type` 값, `start`와 `end`의 짝과 순서 (2026-11-29 추가) | 파일 이름, 틀린 키 | FR-205 |

- 응답: 오류가 없으면 글 수와 용어 수를 한 줄로 찍고 0으로 끝난다.
- 오류: 하나라도 있으면 0이 아닌 코드로 끝난다.

#### 4.7.7 정적 데이터 파일 생성

- 경로: `npm run generate`.
- 입력: `getPosts`, `getGlossary`, `getTree`, `getNotices`의 결과. (2026-11-29 변경. `getNotices`를 더했다)
- 처리: 아래 파일을 `public/` 아래에 쓴다. 형식은 6절에 있다.

| 파일 | 쓰는 부품 |
| --- | --- |
| `data/<locale>/posts.json` | 글 찾기와 읽기 |
| `data/<locale>/shell.json` (2026-11-30 추가) | 셸 (4.2.1) |
| `data/<locale>/search.json` | 검색 |
| `data/glossary/<letter>.json`, `data/glossary/names.json` | 용어사전 |
| `feed.xml`, `en/feed.xml`, `tags/<tag>/feed.xml`, `en/tags/<tag>/feed.xml` | 주소와 검색 색인 |
| `sitemap.xml` | 주소와 검색 색인 |
| `data/<locale>/notices.json` (2026-11-29 추가) | 부가 화면 (4.10.2) |
| `og/<locale>/<slug>-<hash>.png` (2026-11-29 추가) | 부가 화면 (4.10.8). cache 폴더에 있는 것은 복사한다 |

- 응답: 쓴 파일 수.
- 오류: 쓰기 실패는 빌드 실패다.
- 같은 콘텐츠로 두 번 돌리면 바이트 단위로 같은 파일이 나온다. 빌드 시각을 어디에도 넣지 않는다 (FR-162).
