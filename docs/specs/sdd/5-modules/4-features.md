### 5.4 `src/features/`

창마다 폴더 하나다. 컴포넌트는 표로, 테스트 대상인 순수 함수는 소제목으로 적는다.

#### 5.4.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `PostFilter` | `{ parent?: string; category?: string; level: 'all' \| 1 \| 2 \| 3 \| 'study'; sort: 'newest' \| 'oldest' \| 'chapter' }` | FR-44 ~ FR-46 |
| `SearchIndex` | 검색 색인 (4.5.1) | FR-83 |
| `PostHit` | `{ path, title, count, excerpt: { before, match, after } }` | FR-85 |
| `Runner`, `RunResult` | 플레이그라운드 실행기 (4.6.4) | FR-98 |
| `PlaygroundLang` | `'sql' \| 'html' \| 'javascript' \| 'python' \| 'c' \| 'cpp'` | FR-97 |

#### 5.4.2 `latest/`, `posts/`

##### loadPosts

- 시그니처: `loadPosts(locale: Locale): Promise<PostMeta[]>` (`posts/postsStore.ts`)
- 반환·예외: `/data/<locale>/posts.json`의 내용. 한 번 받으면 메모리 것을 돌려준다. 못 받으면 던진다.
- 요구사항: FR-38, FR-42

##### filterPosts

- 시그니처: `filterPosts(posts: PostMeta[], filter: PostFilter): PostMeta[]` (`posts/filter.ts`)
- 반환·예외: 거르고 정렬한 글. `sort: 'chapter'`인데 `category`가 없으면 `newest`로 정렬한다.
- 요구사항: FR-44, FR-45, FR-46

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `LatestWindow` | 최신 글 표, 50개씩 이어 붙이기, 로딩 행 | FR-36 ~ FR-41, FR-153 |
| `PostsWindow` | 카테고리 트리, 난이도와 정렬, 글 표 | FR-42 ~ FR-47 |
| `PostTable` | 두 창이 같이 쓰는 표. 머리 고정, 폰 폭 열 숨김, "AI 생성" 칩, 난이도 칩 | FR-36, FR-39, FR-40, FR-173, DR-7 |
| `AiChip` | "AI 생성" 칩. 로봇 그림, 글자, `title` 설명. 표와 글 창이 같이 쓴다 (2026-11-29 추가) | FR-173, FR-174, FR-187 |
| `CategoryTree` | 접고 펴는 트리 | FR-42, FR-43 |

#### 5.4.3 `folder/`

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `CategoriesWindow` | 상위 카테고리 4개 폴더 (client 창) | FR-48 |
| `FolderView` | server component. 상위 주소면 카테고리 폴더, 카테고리 주소면 글 파일 목록 | FR-49, FR-50, FR-118, FR-120 |
| `FolderToolbar` | "위로" 버튼과 경로 | FR-51, FR-154 |
| `FolderItems` | 항목 선택, 더블클릭과 탭, 제목 자르기 | FR-52 ~ FR-56, FR-155, FR-156 |

- (2026-11-30 추가) 표에 없는 내부 모듈: `posts/usePosts`(창이 `loadPosts`를 부르고 로딩·실패 상태를 갖는 hook), `folder/useFolderMove`(`navigateFolder`와 `router.push`), `folder/route.ts`(폴더 페이지 공용 `parentStaticParams`, `categoryStaticParams`, `folderOf`, `folderMetadata`. 글 창의 `post/route.ts`와 같은 모양) (Claude Opus 5.5 결정, 개발자 위임)

#### 5.4.4 `post/`

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `PostView` | server component. 머리, 본문(목차 열부터 창 오른쪽 끝까지, 글꼴과 글자 크기는 읽기 설정. 2026-12-02 변경. 이전에는 기본 72ch·데스크톱 최대화 110ch/16px, 가운데, 2026-12-01 변경, PR #105), 이전·다음 | FR-57, FR-58, FR-71, FR-106, FR-174, FR-186, FR-289, FR-290 |
| `Toc` | 목차, 스크롤, 지금 섹션 강조 | FR-59 ~ FR-61 |
| `CopyButton` | 코드 복사 | FR-63 |
| `TermPopover` | 용어 링크 클릭을 받아 팝업을 띄운다 | FR-68 ~ FR-70 |
| `Comments` | 댓글 자리가 보일 때 `@giscus/react` 컴포넌트를 그리고 테마를 맞춘다. 창마다 하나 | FR-72, FR-73, FR-111 |
| `mdxComponents` | `mdxComponents(locale): MDXComponents`. mdx에서 쓰는 컴포넌트 표: `SortVisualizer`, `SqlPlayground`, `img`, `pre`(복사 버튼을 붙인다). 표의 가로 스크롤 상자는 콘텐츠 파이프라인(`_rehypeWrapTables`)이 빌드 때 감싼다. (2026-11-30 변경. 이전에는 locale 없는 표였고 `table`도 들어 있었다) | FR-63, FR-65 ~ FR-67, FR-157 |

##### giscusTerm

- 시그니처: `giscusTerm(postPath: string): string` (`post/giscus.ts`)
- 반환·예외: 글 주소에서 맨 앞 `/`를 뗀 문자열. giscus `client.js`의 pathname mapping이 만드는 낱말(`location.pathname.substring(1)`에서 확장자를 지운 값)과 같다.
- 요구사항: FR-72

#### 5.4.5 `glossary/`

##### loadLetter

- 시그니처: `loadLetter(letter: string): Promise<GlossaryTerm[]>` (`glossaryStore.ts`)
- 반환·예외: 그 글자의 용어. 한 번 받으면 메모리 것을 돌려준다. 못 받으면 던진다.
- 요구사항: FR-76

##### loadNames

- 시그니처: `loadNames(): Promise<[slug: string, term: string, letter: string][]>` (`glossaryStore.ts`)
- 반환·예외: 모든 용어의 slug와 이름.
- 요구사항: FR-79, FR-86

##### findTerms

- 시그니처: `findTerms(names: [string, string, string][], query: string): [string, string, string][]` (`glossaryStore.ts`)
- 반환·예외: 이름에 `query`가 든 용어. 대소문자를 가리지 않는다.
- 요구사항: FR-79, FR-86

##### letterOf

- 시그니처: `letterOf(names: [string, string, string][], slug: string): string | null` (`glossaryStore.ts`)
- 반환·예외: `names.json`에서 찾은 그 slug의 글자 섹션. 없는 slug면 `null`. 글자를 slug에서 계산하지 않는다 (4.4.1). (2026-11-29 변경. 이전에는 `letterOfSlug`가 slug의 첫 글자로 계산했다)
- 요구사항: FR-80, FR-88

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `GlossaryWindow` | 글자 섹션, 펼치기와 접기, 찾기 칸, 용어 위치로 스크롤 | FR-74 ~ FR-80 |
| `TermEntry` | 용어 항목 하나 | FR-78 |

- (2026-11-30 추가) 표에 없는 내부 모듈: `glossaryStore`의 `LETTERS`(server 전용인 콘텐츠 모듈 대신 브라우저가 쓰는 글자 목록)와 `_knownLetter`(이미 받은 글자 파일에서 slug의 글자를 찾는다. 4.4.4의 팝업 경로가 `names.json` 없이 여는 방법), `useWindowAddress`(창 path에 query나 hash가 없으면 마운트 뒤 브라우저 주소를 한 번 읽는 hook. 검색 창도 쓴다). `loadLetter`는 받은 항목에 그 글자를 `letter`로 붙여 `GlossaryTerm`으로 돌려준다 (Claude Opus 5.5 결정, 개발자 위임)

#### 5.4.6 `search/`

##### searchPosts

- 시그니처: `searchPosts(index: SearchIndex, query: string): PostHit[]` (`search.ts`)
- 반환·예외: 제목, 요약, 본문에 `query`가 든 글. 제목 일치 먼저, 그다음 본문 일치 횟수 내림차순.
- 요구사항: FR-83, FR-85

##### suggest

- 시그니처: `suggest(query: string, words: string[]): string | null` (`suggest.ts`)
- 반환·예외: 철자가 가까운 낱말 하나. 조건(4.5.4)에 맞는 것이 없으면 `null`.
- 요구사항: FR-91

내부 함수:

- `_excerpt`: 첫 일치 앞뒤 60자를 잘라 낸다
- `_editDistance`: Damerau-Levenshtein 거리

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `SearchWindow` | 글 탭과 용어 탭, 건수, 이어 그리기, 0건 화면 | FR-82, FR-84 ~ FR-91 |

- (2026-11-30 추가) 표에 없는 내부 모듈: `search.ts`의 `loadIndex(locale)`(`/data/<locale>/search.json`을 처음 검색할 때 한 번 받는다. 못 받으면 던지고 다음 호출이 다시 받는다), `types.ts`(`SearchIndex`, `PostHit`). 요약에만 일치한 글은 발췌를 요약에서 뗀다 (Claude Opus 5.5 결정, 개발자 위임)

#### 5.4.7 `rss/`, `profile/`

##### parseFeed

- 시그니처: `parseFeed(xml: string, limit: number): { title: string; link: string; date: string }[]` (`rss/parseFeed.ts`)
- 반환·예외: 피드의 최근 항목. XML이 아니면 빈 배열. `date`는 `pubDate`를 UTC `YYYY-MM-DD`로 바꾼 값이고, 읽을 수 없는 날짜는 적힌 글자 그대로다 (Claude 결정, 2026-11-30).
- 요구사항: FR-94

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `RssWindow` | 피드 목록, 주소 복사, 미리보기 | FR-92 ~ FR-94 |
| `ProfileWindow` | 탭 네 개와 연락 링크 | FR-95, FR-96 |

#### 5.4.8 `playground/`

##### getRunner

- 시그니처: `getRunner(lang: PlaygroundLang): Promise<Runner>` (`runners.ts`)
- 반환·예외: 그 언어의 실행기. 엔진이 필요한 언어는 이때 받는다.
- 요구사항: FR-98, FR-100, NFR-12

##### runWithTimeout (2026-11-30 추가)

- 시그니처: `runWithTimeout(runner: Runner, code: string, options?: { ms?: number; signal?: AbortSignal }): Promise<RunResult>` (`runners.ts`)
- 반환·예외: 실행 결과. `ms`(기본 `RUN_TIMEOUT_MS` 10,000)가 지나면 `TimeoutError`로, `signal`이 먼저 끝나면 그 이유로 reject한다.
- 요구사항: FR-98 (Claude Opus 5.5 결정, 2026-11-30)

##### langOfPath (2026-11-30 추가)

- 시그니처: `langOfPath(path: string | null | undefined): PlaygroundLang | null` (`address.ts`)
- 반환·예외: `/<locale>/playground/<lang>/`의 언어. 여섯 언어 밖이면 null.
- 요구사항: FR-159 (Claude Opus 5.5 결정, 2026-11-30)

##### parseTrace (2026-11-30 추가)

- 시그니처: `parseTrace(stdout: string): Trace` (`trace.ts`)
- 반환·예외: `SortVisualizer` 프로그램이 찍은 단계(`INIT`, `PHASE`, `CMP`, `SWAP`, `SET`, `SORTED`, `DONE`, 탐색은 `TARGET`, `RANGE`, `RESULT`)를 다시 돌린 화면 프레임과 문제 목록 (`noInit`, `range`, `noDone`, `mismatch`, `unsorted`, `wrongResult`).
- 요구사항: FR-67 (Claude Opus 5.5 결정, 2026-11-30)

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `PlaygroundWindow` | 언어 고르기, 편집기, 실행, 초기화, 결과, 전송 안내 | FR-97 ~ FR-99, FR-159, FR-161 |
| `SqlPlayground`, `SortVisualizer` | 글 안에서 쓰는 mdx 컴포넌트 | FR-67 |

#### 5.4.9 `states/`

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `LoadingPane` | 모래시계, 진행 막대, 문구 | FR-112, DR-9 |
| `ErrorDialog` | 404 대화상자. 들어온 주소, 확인, 글 목록. 창 관리자 안에서는 `error` 창 본문이고, 밖(`global-not-found.tsx`, `[locale]` 밖 주소)에서는 주소에서 언어를 읽고 "글 목록"이 `/<locale>/posts/` 링크다 (2026-11-30 추가, Claude Opus 5.5 결정, 2026-11-30) | FR-114 ~ FR-116 |
| `NotFound` (2026-11-30 추가) | `[locale]/not-found.tsx`가 그린다. 아무것도 그리지 않고 `notFound` 동작을 보내, 없는 글·폴더 slug의 직접 진입 창을 `error` 창으로 바꾼다 (4.1.6) | FR-114 |
| `FetchError` | "받아 오지 못했어요"와 다시 시도 버튼. 데이터 파일을 받는 창이 같이 쓴다. `inline`이면 문구와 버튼만 내서 표 행이나 안내 줄 안에 들어간다(글 표, 용어사전, 검색 결과), 아니면 창 본문을 채운다(route 창 받기 실패) (2026-11-30 추가) | 4.1.2 |
