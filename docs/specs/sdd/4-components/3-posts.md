### 4.3 글 찾기와 읽기 (FR-36 ~ FR-73, FR-153 ~ FR-157, FR-173 ~ FR-174, FR-186 ~ FR-187)

| 항목 | 내용 |
| --- | --- |
| 책임 | 최신 글 창, 글 목록 창, 카테고리 창과 폴더 창, 글 창을 그린다. 글 본문의 목차, 코드 블록, 수식, 용어 링크 팝업, 이전·다음 글, 댓글을 맡는다 |
| 제공 인터페이스 | 주소 `/<locale>/blog/<parent>/`, `/<locale>/blog/<parent>/<category>/`, `/<locale>/blog/<parent>/<category>/<slug>/`, `/<locale>/posts/`. 정적 데이터 파일 `/data/<locale>/posts.json`. FR-36 ~ FR-73, FR-153 ~ FR-157, FR-173, FR-174. 사용사례: UC-1, UC-2, UC-3, UC-5 |
| 의존 | 창 관리자, 셸(`ShellData`), 콘텐츠 파이프라인(글, mdx 컴파일, 카테고리 트리), 용어사전(팝업 데이터), 주소와 검색 색인(metadata) |
| 구현 모듈 | `src/features/latest/`, `posts/`, `folder/`, `post/`, `src/app/[locale]/blog/...`, `src/app/[locale]/@window/(.)blog/...` |

#### 4.3.1 구성

글 하나의 목록용 정보는 `PostMeta`다. 본문은 들어 있지 않다.

```ts
type PostMeta = {
  path: string;          // '/kr/blog/dev/git/branch-basics/'
  slug: string;
  parent: string;
  category: string;
  title: string;
  date: string;          // 'YYYY-MM-DD'
  lastmod: string | null;
  level: 1 | 2 | 3 | null;      // 학습 글과 값이 없는 글은 null, 화면에는 '—' (DR-7)
  study: boolean;        // cs-fundamentals 아래 글
  aiGenerated: boolean;
  hasTranslation: boolean;
  order: number;         // 같은 카테고리 안 장 순서 (자연 정렬)
};
```

`/data/<locale>/posts.json`은 그 언어 발행 글 전부의 `PostMeta` 배열이고 발행일 내림차순이다. 최신 글 창의 둘째 묶음부터와 글 목록 창이 이 파일 하나를 쓴다.

#### 4.3.2 최신 글 창 (FR-36 ~ FR-41, FR-153, FR-173)

- 경로: 홈의 기본 창, 바탕화면 아이콘, 작업 표시줄.
- 입력: `ShellData.latest`(첫 50개), `ShellData.totalPosts`.
- 처리: 첫 50개는 받은 데이터로 바로 그린다. 서버 HTML에도 들어간다 (DR-11). 표 끝의 감시 요소가 `IntersectionObserver`에 걸리고 남은 글이 있으면 `posts.json`을 받는다. 받는 동안 "불러오는 중" 행을 그린다 (FR-153). 받은 뒤로는 메모리에서 50개씩 이어 붙인다 (FR-38).
- 응답: 열은 제목, 카테고리, 난이도, 날짜다. 머리 행은 `position: sticky`다 (FR-39). 폭 640px 이하에서는 카테고리 열과 날짜 열을 CSS로 숨긴다 (FR-40). 행은 `WindowLink`다 (FR-41). AI 글은 제목 뒤에 "AI 생성" 칩이 붙는다 (FR-173). 칩은 글 창의 것과 같은 컴포넌트(`AiChip`)이고 같은 `title` 설명을 갖는다 (FR-187).
- 오류: `posts.json`을 못 받으면 로딩 행 자리에 "받아 오지 못했어요"와 다시 시도 버튼을 둔다.

#### 4.3.3 글 목록 창 (FR-42 ~ FR-47, FR-173)

- 경로: 작업 표시줄 "글 목록", 시작 메뉴, `/<locale>/posts/`.
- 입력: `ShellData.tree`, `posts.json`.
- 처리: 창을 열 때 `posts.json`을 받는다(이미 받았으면 메모리 것을 쓴다). 거르기와 정렬은 순수 함수 `filterPosts(posts, { parent, category, level, sort })` 하나가 한다. 난이도 값은 `all`, `1`, `2`, `3`, `study`다 (FR-45). 정렬 값은 `newest`, `oldest`, `chapter`이고 `chapter`는 `category`가 정해졌을 때만 고를 수 있다 (FR-46).
- 응답: 왼쪽 트리는 상위가 접힌 채로 시작한다 (FR-43). 트리 항목을 고르면 표가 그 안의 글만 보여준다 (FR-44). 행은 `WindowLink`다 (FR-47).
- 오류: 최신 글 창과 같다.

#### 4.3.4 카테고리 창과 폴더 창 (FR-48 ~ FR-56, FR-154 ~ FR-156, FR-118, FR-120)

- 경로: 카테고리 창(client 창), `/<locale>/blog/<parent>/`, `/<locale>/blog/<parent>/<category>/`.
- 입력: `ShellData.tree`, 빌드 때 그린 폴더 내용.
- 처리:
  - 카테고리 창은 `tree`의 상위 4개를 폴더로 그린다 (FR-48). 폴더를 더블클릭하면 `folder:<parent>` 창을 연다.
  - 폴더 창의 내용은 server component `FolderView`가 그린다. 상위 주소에서는 그 아래 카테고리를 큰 폴더 아이콘과 글 수로(트리 순서) (FR-49), 카테고리 주소에서는 그 카테고리의 글을 장 순서로 파일 아이콘과 제목 한 줄로 그린다 (FR-50). 글 항목은 글 주소로 가는 `WindowLink`라서 서버 HTML에 글 링크가 전부 들어간다 (FR-120).
  - 폴더를 더블클릭하면 같은 창이 그 카테고리 주소로 이동한다 (FR-54). "위로"는 카테고리 주소에서 상위 주소로 이동한다 (FR-154). 상위 주소에서는 "위로"가 비활성이다. 글을 더블클릭하면 글 창을 연다 (FR-155).
- 응답: 주소 막대 자리에 상위 이름과 카테고리 이름으로 된 경로를 보여준다 (FR-51). 한 번 클릭은 선택, 빈 곳 클릭은 해제다 (FR-52, FR-53). 폰 폭에서는 한 번 탭이 열기다 (FR-55). 제목은 CSS로 한 줄에서 자르고 `title` 속성에 전체 제목을 넣는다 (FR-56, FR-156). 트리에 있고 글이 0편인 카테고리는 빈 폴더 창을 그린다 (FR-118).
- 오류: 트리에도 없고 글도 없는 `<parent>`나 `<category>`는 빌드 때 페이지가 만들어지지 않아 404다.

#### 4.3.5 글 창 (FR-57 ~ FR-67, FR-71, FR-106, FR-157, FR-174)

- 경로: `/<locale>/blog/<parent>/<category>/<slug>/`.
- 입력: 글 mdx, 같은 카테고리 글의 장 순서.
- 처리: server component `PostView`가 빌드 때 그린다. 직접 들어온 페이지와 가로챈 route가 같은 `PostView`를 쓴다.
  - 머리: 제목, 정보 줄(카테고리, 난이도 칩, 발행일, `lastmod`가 있으면 수정일, AI 글이면 "AI 생성" 칩) (FR-57, FR-58, FR-174). 칩의 `title`은 사전의 설명 문구다 (FR-187, 2026-11-29 추가). 영어 글이면 번역본 띠와 같은 slug의 한국어 글 링크가 붙는다 (FR-106).
  - 본문: 콘텐츠 파이프라인이 컴파일한 mdx. 코드 블록은 빌드 때 구문 강조가 끝난 HTML이다 (FR-62). 파일 이름이 있으면 블록 위에 탭으로 그린다 (FR-157). 수식은 빌드 때 KaTeX 마크업이 된다 (FR-64). 표는 가로 스크롤 상자로 감싼다 (FR-65). 이미지는 `/static/images/...` 그대로 `<img loading="lazy">`로 낸다 (FR-66). `SortVisualizer`, `SqlPlayground`는 mdx 컴포넌트 표에 등록한 client component다 (FR-67).
  - 꼬리: 장 순서로 이전 글과 다음 글 링크가 있다 (FR-71). 그 아래에 댓글 자리가 있다.
- 응답: 본문 단은 너비 상한 없이 목차 열의 오른쪽 끝부터 창 스크롤 영역의 오른쪽 끝까지 채운다. 글 창의 스크롤 영역은 grid 두 열(목차 열 `--post-toc-width`, 본문 영역 `minmax(0, 1fr)`)이고 본문 단은 본문 영역 전체 폭이다. 좌우 안쪽 여백은 같다(기본 `24px`, 데스크톱 최대화 `32px`). 글꼴은 `--reading-font`, 본문 글자 크기는 `--reading-size`이고 제목(1.5em), h2(1.25em), h3(1.0625em), 코드(0.875em)는 본문 크기에 대한 비율이다 (FR-186, FR-289, FR-290). (2026-12-02 변경. 이전에는: 본문 단은 기본 상태에서 `max-width: 72ch`이고, 데스크톱(폭 641px 이상)에서 창을 최대화하면 `max-width: 110ch`, `padding: 32px 56px`, 본문 `16px`(제목 `30px`, 헤딩 `16px`, 코드 `14px`)로 넓어지며 창 본문 영역의 가운데에 놓인다. 목차는 그 영역 밖 왼쪽 열에 고정된다. 글 창의 스크롤 영역은 grid 두 열(목차 열, 본문 영역)이고 본문 영역 안에서 본문 단에 `margin-inline: auto`를 준다. 창을 최대화해도 본문이 왼쪽에 붙지 않는다 (FR-186. 2026-12-01 변경, PR #105. 이전에는 창을 최대화해도 `max-width: 72ch`라고 적었다).)
- 오류: mdx 컴파일이 실패하면 빌드가 실패한다 (NFR-6).

브라우저에서 붙는 동작은 client component 셋이다.

| 컴포넌트 | 하는 일 | FR |
| --- | --- | --- |
| `Toc` | 빌드 때 뽑은 헤딩 목록을 받는다. 항목을 누르면 창의 스크롤 영역 안에서 그 헤딩으로 `scrollIntoView` 한다. `IntersectionObserver`로 지금 섹션을 강조한다. 감시의 root는 문서가 아니라 창의 스크롤 영역이다 | FR-59, FR-60, FR-61 |
| `CopyButton` | 코드 블록의 글자를 `navigator.clipboard.writeText`로 넣는다 | FR-63 |
| `Comments` | 4.3.7 | FR-72, FR-73, FR-111 |
| `AdSlot` (2026-11-29 추가) | 본문 끝의 정사각형 광고 단위 하나. 4.10.9 (같은 날 변경. 이전에는 본문 안에도 있었다) | FR-149, FR-228 ~ FR-231, FR-259, FR-269 |

#### 4.3.6 용어 링크 팝업 (FR-68 ~ FR-70)

- 경로: 본문의 용어 링크 클릭.
- 입력: 링크의 `data-term` (용어 slug).
- 처리: 빌드가 용어 링크를 `<a class="gl" data-term="<slug>" data-letter="<letter>" href="/<locale>/glossary/#<slug>">`로 만든다 (FR-68, FR-138). 글 창의 client component `TermPopover`가 본문의 클릭을 한 곳에서 받아(event delegation) 기본 이동을 막고, `data-letter`의 글자 파일(`/data/glossary/<letter>.json`)을 받아 팝업을 그린다 (FR-69). (2026-11-29 변경. `data-letter`를 더했다)
- 응답: 팝업은 용어 이름, 현재 언어 설명, 카테고리, "사전에서 보기"를 보여준다. "사전에서 보기"는 용어사전 창을 `#<slug>` 위치로 연다 (FR-70).
- 오류: 글자 파일을 못 받으면 팝업 없이 링크의 원래 동작(용어사전 주소로 이동)을 그대로 둔다. JavaScript가 꺼져 있어도 링크는 용어사전 주소로 간다.

#### 4.3.7 댓글 (FR-72, FR-73, FR-111)

- 경로: 글 창을 댓글 자리까지 스크롤.
- 입력: 글 주소, 화면 모드.
- 처리: 댓글 자리가 `IntersectionObserver`에 걸리면 그때 giscus를 그린다 (FR-73). giscus는 `client.js` script가 아니라 npm `@giscus/react` 컴포넌트로 그린다. 창마다 컴포넌트 하나가 자기 자리에 iframe을 하나 만든다. `client.js`는 문서에서 첫 `.giscus` 요소를 찾아 iframe을 붙이므로(`document.querySelector(".giscus")`, 2026-11-29 `giscus.app/client.js`를 읽어 확인) 글 창이 둘 열리면 둘째 댓글이 첫 창에 붙는다. 설정은 옛 레포의 Discussions, 찾는 낱말은 그 창의 글 주소에서 맨 앞 `/`를 뗀 문자열이다. `client.js`의 pathname mapping도 `location.pathname`에서 맨 앞 `/`를 떼고 확장자만 지운 값을 쓰므로 낱말이 같고 기존 댓글이 그대로 붙는다 (FR-72). (2026-11-29 변경. 이전에는 giscus script를 넣는다고 적었다)
- 댓글을 쓰려고 GitHub에 로그인한 방문자는 giscus가 이 사이트의 localStorage에 `giscus-session`을 남긴다(`client.js`에서 확인. `@giscus/react`도 같은 세션을 쓰는지는 확인 전이다). DR-12와 어긋나므로 12.2에 미결로 둔다.
- 응답: 화면 모드가 바뀌면 giscus iframe에 `postMessage`로 테마를 보낸다 (FR-111). 테마 값은 `${location.origin}/static/giscus/${mode}.css`이며, `/static/giscus/:path*` 응답에 `Access-Control-Allow-Origin: *` 헤더를 붙여 giscus iframe이 사용자 정의 테마 CSS를 받아 간다 (2026-12-01 추가, PR #105).
- 오류: giscus가 뜨지 않으면 댓글 자리는 비어 있고 글은 그대로 읽힌다.

#### 4.3.8 미리 받기 (NFR-2)

`WindowLink`는 화면에 보인다고 미리 받지 않는다(`prefetch={false}`). 최신 글 표 50행을 전부 미리 받으면 첫 화면 전송량(NFR-3)이 늘기 때문이다. 대신 `pointerenter`와 `touchstart`에서 `router.prefetch(path)`를 부른다. 클릭 전에 payload가 와 있으면 창이 로딩 표시 없이 열린다.

#### 4.3.9 시퀀스

용어 뜻 보기 (UC-3).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant T as TermPopover
  participant E as Cloudflare edge
  participant WM as 창 관리자
  V->>T: 용어 링크 클릭
  T->>E: GET /data/glossary/t.json (받은 적 있으면 생략)
  E-->>T: 그 글자의 용어 배열
  T-->>V: 뜻 풀이 팝업
  V->>T: "사전에서 보기"
  T->>WM: open(glossary, '/kr/glossary/#tailscale')
  WM-->>V: 용어사전 창, 그 용어 위치
```
