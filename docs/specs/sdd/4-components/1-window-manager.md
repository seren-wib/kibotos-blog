### 4.1 창 관리자 (FR-21 ~ FR-35, FR-151 ~ FR-152, FR-112 ~ FR-116)

| 항목 | 내용 |
| --- | --- |
| 책임 | 창의 열림, 위치, 크기, 앞뒤 순서, 최소화와 최대화를 한 곳에서 다룬다. 창과 브라우저 주소를 맞춘다. 서버가 그린 창 내용을 받아 보관한다. 로딩 표시와 404 대화상자를 띄운다 |
| 제공 인터페이스 | React context `useWindows()` (상태 읽기, `dispatch`), 컴포넌트 `WindowLink`, `RouteWindow`, `WindowFrame`. FR-21 ~ FR-35, FR-151, FR-152, FR-112 ~ FR-116 |
| 의존 | 셸(창 관리자를 감싸고 작업 표시줄이 상태를 읽는다), 주소와 검색 색인(창 주소 형식) |
| 구현 모듈 | `src/windows/reducer.ts`, `registry.ts`, `url.ts`, `WindowManager.tsx`, `WindowFrame.tsx`, `RouteWindow.tsx`, `WindowLink.tsx`, `src/features/states/` |

#### 4.1.1 구성

창은 두 종류다.

| 종류 | 창 | 내용이 오는 곳 | 주소 |
| --- | --- | --- | --- |
| route 창 | 글, 상위 카테고리 폴더, 카테고리 폴더 | 서버가 빌드 때 그린 것. 셸 안에서 열면 가로챈 route(`@window/(.)blog/...`)의 RSC payload, 직접 들어오면 그 주소의 페이지 | SRS 6.1의 주소 (FR-117, FR-118) |
| client 창 | 최신 글, 카테고리, 글 목록, 용어사전, 프로필, 플레이그라운드, RSS 구독, 검색 결과 | 브라우저에서 그린다. 셸이 처음 받은 데이터나 정적 데이터 파일을 쓴다 | 아래 표. 최신 글과 카테고리 창은 주소를 바꾸지 않는다 |

client 창의 주소 (FR-151, FR-152). SRS가 SDD에 넘긴 결정이다. 근거는 12.1에 있다.

| 창 | 주소 | 창 종류 값 |
| --- | --- | --- |
| 글 목록 | `/<locale>/posts/` | `posts` |
| 용어사전 | `/<locale>/glossary/`, 용어 위치는 `#<slug>` (FR-80) | `glossary` |
| 프로필 | `/<locale>/about/` | `profile` |
| 플레이그라운드 | `/<locale>/playground/`, `/<locale>/playground/<lang>/` | `playground` |
| RSS 구독 | `/<locale>/rss/` | `rss` |
| 검색 결과 | `/<locale>/search/?q=<검색어>` | `search` |

창 상태는 객체 하나다.

```ts
type WindowKind =
  | 'latest' | 'categories' | 'posts' | 'glossary' | 'profile' | 'playground' | 'rss' | 'search'
  | 'folder' | 'post' | 'error';

type WindowState = {
  id: string;            // 'latest', 'glossary', 'folder:dev', 'post:/kr/blog/dev/git/x/', 'error'
  kind: WindowKind;
  path: string | null;   // 이 창의 주소. 주소를 바꾸지 않는 창은 null
  title: string;
  status: 'loading' | 'ready';
  minimized: boolean;
  maximized: boolean;
  rect: { x: number; y: number; w: number; h: number };
  restore: { x: number; y: number; w: number; h: number } | null;  // 최대화 전 자리
  z: number;
  entry: boolean;        // 이 주소로 직접 들어와 생긴 창인가
};

type WindowsState = { windows: WindowState[]; nextZ: number; phone: boolean };
```

- 닫힌 창은 `windows`에 없다. 주 메뉴에 있는 창(홈 제외 5개)의 작업 표시줄 버튼은 창이 없어도 보이고, 그 밖의 창은 `windows`에 있을 때만 버튼이 생긴다 (FR-9, FR-27).
- 폴더 창의 id는 `folder:<parent>`다. 상위 폴더에서 카테고리로 들어가면 같은 창의 `path`와 `title`만 바뀐다 (FR-54).
- 창 기본 자리와 크기는 종류별 표(`registry.ts`)에 있다. 화면 폭에 대한 비율로 적고 열 때 px로 바꾼다.

#### 4.1.2 창 열기와 주소 (FR-32, FR-33, FR-151)

- 경로: `WindowLink`를 클릭하거나, 다른 부품이 `dispatch({ type: 'open', ... })`을 부른다.
- 입력: 창 종류, 주소, 제목.
- 처리:
  1. 같은 id의 창이 있으면 앞으로 가져오고 최소화를 푼다. route 창이면 `history.pushState`로 주소만 그 창의 주소로 바꾼다. 서버 요청은 없다.
  2. 없는 client 창이면 상태에 더하고, 주소가 있는 창이면 `history.pushState`로 주소를 바꾼다 (FR-151).
  3. 없는 route 창이면 `status: 'loading'`인 창을 먼저 더하고 `router.push(path)`를 부른다. Next.js가 가로챈 route의 RSC payload를 받아 `@window` 슬롯에 그리면, 그 안의 `RouteWindow`가 본문을 창 저장소에 넘기고 창이 `ready`가 된다 (FR-33).
- 응답: 창이 맨 앞에 열린다. 문서는 다시 로드되지 않는다 (FR-32).
- 오류: RSC payload를 못 받으면 창 안에 "받아 오지 못했어요"와 다시 시도 버튼을 보여준다. 창은 닫지 않는다.

주소 규칙은 하나다. **주소는 가장 마지막에 주소를 바꾸며 연 창을 가리킨다.** 앞으로 가져오기, 최소화, 최대화, 이동은 주소를 바꾸지 않는다. 지금 주소의 주인인 창을 닫으면 `history.replaceState`로 남은 창 중 맨 앞 창의 주소, 없으면 `/<locale>/`로 바꾼다.

#### 4.1.3 직접 진입 (FR-29, FR-30, FR-35, FR-152)

- 경로: 창 주소를 새 탭이나 검색 결과에서 연다.
- 입력: pathname, 화면 폭.
- 처리: 창 관리자의 첫 상태를 pathname에서 만든다(`initialState`). 서버 렌더와 브라우저 첫 렌더가 같은 상태를 쓴다.

| pathname | 첫 상태 |
| --- | --- |
| `/<locale>/` | 최신 글, 용어사전, 카테고리 창 세 개. 기본 자리 (FR-29) |
| 글, 상위 카테고리, 카테고리 주소 | 그 route 창 하나, `maximized: true`, `entry: true` (FR-35) |
| client 창 주소 | 그 창 하나, `maximized: true`, `entry: true` (FR-152, FR-101, FR-158 ~ FR-160) |
| 없는 주소 | `error` 창(오류 대화상자) 하나 (FR-114) |

- 응답: 직접 들어온 route 창은 창 저장소를 거치지 않고 페이지(`children`)가 창 틀 안에 본문을 바로 그린다. 그래서 첫 HTML에 본문이 있다 (FR-119).
- 오류: 해당 없음.
- 폰 폭: 서버는 화면 폭을 모른다. 홈의 기본 창 세 개는 `data-default-window` 표시를 달고, CSS가 폭 640px 이하에서 이 표시가 달린 창을 숨긴다. 브라우저에서 뜬 뒤 `phone: true`가 되면 reducer가 기본 창을 닫는다 (FR-30). 폰 폭에서 여는 창은 언제나 `maximized: true`다 (FR-31).

#### 4.1.4 뒤로 가기 (FR-34)

- 경로: 브라우저의 뒤로, 앞으로.
- 입력: `popstate` 뒤의 pathname.
- 처리: 떠난 주소의 창을 닫는다. 새 pathname의 창이 열려 있으면 앞으로 가져온다. 새 pathname이 client 창 주소인데 창이 없으면 연다. route 창 주소인데 창이 없으면 `router.replace(path)`로 받아 연다.
- 응답: 주소가 이전으로 돌아가고 문서는 다시 로드되지 않는다.
- 오류: 해당 없음.

#### 4.1.5 창 조작 (FR-21 ~ FR-28)

| 조작 | action | 결과 | FR |
| --- | --- | --- | --- |
| 제목 막대 끌기 | `move` | `rect.x`, `rect.y`가 끈 만큼 바뀐다. 최대화 상태에서는 무시한다 | FR-22 |
| 최소화 버튼 | `minimize` | `minimized: true`. 작업 표시줄 버튼은 남는다 | FR-23 |
| 최대화 버튼, 제목 막대 더블클릭 | `toggleMaximize` | 최대화하면 `restore`에 지금 자리를 넣고, 다시 누르면 `restore`로 돌아간다 | FR-24, FR-25, FR-26 |
| 닫기 버튼 | `close` | `windows`에서 뺀다 | FR-27 |
| 창 클릭 | `focus` | `z`를 `nextZ`로 올린다. `z`가 가장 큰 창이 활성 창이다 | FR-28 |
| 작업 표시줄 "홈" | `minimizeAll` | 모든 창 `minimized: true` | FR-13 |
| 작업 표시줄 창 버튼 | `taskbarClick` | 없거나 최소화면 열고, 맨 앞이면 최소화하고, 뒤에 있으면 앞으로 | FR-10, FR-11, FR-12 |

끌기는 pointer event로 받고, 끄는 동안에는 창 틀의 CSS `transform`만 바꾸다가 놓을 때 `move`를 한 번 보낸다. 최대화 크기는 상단바와 작업 표시줄 사이 영역이고 CSS가 정한다(상태에는 px를 넣지 않는다).

#### 4.1.6 로딩과 오류 (FR-112 ~ FR-116)

- 로딩: `status: 'loading'`인 창은 본문 자리에 모래시계, 진행 막대, "서버에서 받아 오고 있어요"를 그린다 (FR-112, DR-9). `loading` 창이 하나라도 있으면 `<html data-busy>`가 붙고 CSS가 커서를 모래시계로 바꾼다 (FR-113).
- 404: `src/app/[locale]/not-found.tsx`가 404 응답으로 셸을 그리고, 창 관리자의 첫 상태가 `error` 창이 된다. 대화상자는 `location.pathname`을 보여준다 (FR-114). "확인"은 `/<locale>/`로 가는 링크다 (FR-115). "글 목록"은 `error` 창을 닫고 글 목록 창을 연다 (FR-116).
- 언어 접두사가 `kr`, `en`이 아닌 주소는 `proxy.ts`가 `/kr`을 붙여 보내므로(FR-164) 404 화면은 언제나 `/<locale>/` 아래에서 뜬다.

#### 4.1.7 상태

```mermaid
stateDiagram-v2
  [*] --> 없음
  없음 --> 로딩: open (route 창, 내용 없음)
  없음 --> 보통: open (client 창)
  없음 --> 최대화: 직접 진입, 폰 폭에서 open
  로딩 --> 보통: RouteWindow 등록
  보통 --> 최대화: toggleMaximize
  최대화 --> 보통: toggleMaximize
  보통 --> 최소화: minimize, minimizeAll
  최대화 --> 최소화: minimize, minimizeAll
  최소화 --> 보통: taskbarClick (최대화 아니었음)
  최소화 --> 최대화: taskbarClick (최대화였음)
  보통 --> 없음: close, 뒤로 가기
  최대화 --> 없음: close, 뒤로 가기
  최소화 --> 없음: close
```

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| 없음 | `open` (route 창) | 로딩 |
| 없음 | `open` (client 창) | 보통 (폰 폭이면 최대화) |
| 로딩 | `RouteWindow` 등록 | 보통 (폰 폭이면 최대화) |
| 보통 | `toggleMaximize` | 최대화 |
| 최대화 | `toggleMaximize` | 보통 (`restore` 자리) |
| 보통, 최대화 | `minimize`, `minimizeAll`, 맨 앞에서 `taskbarClick` | 최소화 |
| 최소화 | `taskbarClick`, `open` | 최소화 전 상태 |
| 보통, 최대화, 최소화 | `close` | 없음 |
| 보통, 최대화 | 뒤로 가기로 이 창의 주소를 떠남 | 없음 |

#### 4.1.8 시퀀스

홈에서 글 열기 (FR-32, FR-33, UC-1).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant WL as WindowLink
  participant WM as 창 관리자
  participant R as Next.js router
  participant E as Cloudflare edge
  participant RW as RouteWindow
  V->>WL: 최신 글 행 클릭
  WL->>WM: open(post, path, title)
  WM-->>V: 로딩 창 표시, 커서 모래시계
  WL->>R: router.push(path)
  R->>E: GET path?_rsc=... (prefetch했으면 생략)
  E-->>R: 가로챈 route의 RSC payload
  R->>RW: @window 슬롯에 그림
  RW->>WM: register(id, 본문)
  WM-->>V: 창에 본문 표시, 주소는 글 주소
```

글 주소로 직접 들어오기 (FR-35, FR-119, UC-2).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant E as Cloudflare edge
  participant N as Next.js
  participant WM as 창 관리자
  V->>E: GET /kr/blog/dev/git/x/
  alt edge에 cache 있음
    E-->>V: HTML (본문 포함)
  else 없음
    E->>N: Tunnel로 전달
    N-->>E: 빌드 때 만든 HTML
    E-->>V: HTML (본문 포함)
  end
  V->>WM: hydrate
  WM-->>V: 글 창 하나, 최대화 (initialState)
```
