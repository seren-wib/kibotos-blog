### 5.2 `src/windows/`

#### 5.2.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `WindowKind` | 창 종류 값 (4.1.1) | FR-151 |
| `WindowState` | 창 하나의 상태 (4.1.1) | FR-21 ~ FR-28 |
| `WindowsState` | 창 전체와 `nextZ`, `phone` | FR-28, FR-31 |
| `WindowAction` | `open`, `register`, `fail`, `retry` (2026-11-30 추가, 4.1.2), `notFound` (2026-11-30 추가, 4.1.6), `close`, `minimize`, `toggleMaximize`, `focus`, `move`, `minimizeAll`, `taskbarClick`, `navigateFolder`, `popstate`, `setPhone` | FR-10 ~ FR-13, FR-22 ~ FR-28, FR-34 |
| `WindowSpec` | 창 종류별 기본값: 제목 키, 아이콘, 기본 자리와 크기, 주 메뉴 여부, 주소를 만드는 함수 | FR-8, FR-9 |

#### 5.2.2 `reducer.ts`

##### windowsReducer

- 시그니처: `windowsReducer(state: WindowsState, action: WindowAction): WindowsState`
- 반환·예외: 다음 상태. 순수 함수이고 던지지 않는다. 모르는 창 id에 대한 action은 상태를 그대로 돌려준다.
- 요구사항: FR-10 ~ FR-13, FR-22 ~ FR-28, FR-30, FR-31, FR-34

##### initialState

- 시그니처: `initialState(pathname: string): WindowsState`
- 반환·예외: 그 주소로 직접 들어왔을 때의 첫 상태 (4.1.3). 서버와 브라우저가 같은 값을 얻는다.
- 요구사항: FR-29, FR-35, FR-101, FR-114, FR-152, FR-158 ~ FR-160

##### activeWindow

- 시그니처: `activeWindow(state: WindowsState): WindowState | null`
- 반환·예외: 최소화되지 않은 창 중 `z`가 가장 큰 것.
- 요구사항: FR-28

내부 함수:

- `_bringToFront`: 창의 `z`를 `nextZ`로 올린다
- `_defaultRect`: 창 종류의 기본 자리와 크기를 낸다

#### 5.2.3 `registry.ts`

##### windowSpec

- 시그니처: `windowSpec(kind: WindowKind): WindowSpec`
- 반환·예외: 그 종류의 기본값.
- 요구사항: FR-8, FR-9, FR-29

#### 5.2.4 `url.ts`

##### windowFromPath

- 시그니처: `windowFromPath(pathname: string): { id: string; kind: WindowKind; path: string } | null`
- 반환·예외: 주소가 가리키는 창. 홈과 모르는 주소는 `null`.
- 요구사항: FR-33, FR-35, FR-152

##### pathOfWindow

- 시그니처: `pathOfWindow(kind: WindowKind, locale: Locale, params?: Record<string, string>): string | null`
- 반환·예외: 창의 주소. 주소를 바꾸지 않는 창(`latest`, `categories`)은 `null`.
- 요구사항: FR-33, FR-151

##### syncUrl

- 시그니처: `syncUrl(prev: WindowsState, next: WindowsState, locale: Locale): void`
- 반환·예외: 주소의 주인 창이 닫혔으면 `history.replaceState`로 주소를 맞춘다 (4.1.2의 주소 규칙). 브라우저에서만 부른다. 주인이 닫혔는지는 id로 본다: 같은 id의 창이 남아 있으면 `navigateFolder`로 path가 바뀌었어도 닫힌 것이 아니고, 새 주소는 뒤따르는 `router.push`가 넣는다 (2026-11-30 변경. 이전에는 id와 path가 둘 다 같아야 남은 창으로 봤고, 폴더 창 안 이동이 `history.back()`을 불렀다) (Claude Opus 5.5 결정, 개발자 위임)
- 요구사항: FR-33, FR-34, FR-54, FR-154

#### 5.2.5 컴포넌트

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `WindowManager` | reducer와 창 저장소(창 id → 서버가 그린 본문)를 갖는 provider. `usePathname()`으로 첫 상태를 만들고, `popstate`와 화면 폭 변화를 듣고, 창을 `WindowFrame`으로 그린다. `@window` 슬롯을 받아 그대로 그린다(슬롯 안의 `RouteWindow`는 아무것도 그리지 않는다) | FR-21 ~ FR-35, FR-151, FR-152 |
| `WindowFrame` | 제목 막대(16×16 `window-icon`과 제목), 최소화(`_`)·최대화(`□`)/복원(`❐`)·닫기(`×`) 버튼, 본문 영역 (2026-12-01 보강, PR #105). 끌기와 더블클릭을 받는다. `status: 'loading'`이면 로딩 화면을 그린다. (2026-11-30 추가) `status: 'error'`면 `FetchError`를 그리고 다시 시도는 context의 `retry(id)`를 부른다. `error`, `info`는 닫기 버튼만 있는 대화상자 틀이다 (Claude Opus 5.5 결정, 2026-11-30) | FR-21 ~ FR-28, FR-112 |
| `RouteWindow` | route 페이지가 쓴다. `entry`면 창 틀과 본문을 그 자리에 그리고, 가로챈 route면 본문과 `meta`(번역 여부)를 창 저장소에 넘기고 아무것도 그리지 않는다 (3.1). 직접 들어온 폴더 창이 다른 폴더로 옮겨 가 path가 자기 주소와 다르면 창 저장소의 본문을 그린다 (2026-11-30 추가, Claude Opus 5.5 결정, 개발자 위임) | FR-33, FR-35, FR-54, FR-104, FR-119 |
| `WindowLink` | route 창을 여는 링크. `href`를 가진 `a`라서 JavaScript 없이도 이동한다. 클릭하면 로딩 창을 먼저 열고 `router.push`를 부른다. `pointerenter`에서 미리 받는다 | FR-32, FR-33, FR-41, FR-47, NFR-2, NFR-19 |
| `ClientWindowRoute` | client 창 주소의 페이지가 쓴다. 그 창의 첫 상태(데이터 파일 없이 그릴 수 있는 것)를 서버 HTML에 그리고, 브라우저에서는 창 관리자가 같은 컴포넌트로 이어받는다 (4.1.3) | FR-101, FR-152 |

- (2026-11-30 추가) `WindowManager`의 props는 `windowSlot`, `children`, client 창 종류별 본문 컴포넌트 `views`, 창 틀 문구 `labels`(`loading`, `failed`, `retry` 포함. 셸은 사전의 `states`에서 넘긴다), 보이는 제목을 내는 `titleOf`, 받기 실패까지 기다리는 `loadTimeoutMs`(기본 `LOAD_TIMEOUT_MS` 10초)다 (2026-11-30 변경, Claude Opus 5.5 결정, 2026-11-30). client 창의 `title`에는 사전 키(`windowSpec(kind).titleKey`)가 들어가고, 셸이 `titleOf`와 `labels`로 사전 값을 넘긴다 (NFR-32). 직접 들어온 창(`entry`)은 `RouteWindow`나 `ClientWindowRoute`가 `children` 자리에 그리고, `WindowManager`는 그 밖의 창만 그린다 (Claude Opus 5.5 결정, 개발자 위임).

##### useWindows

- 시그니처: `useWindows(): { state: WindowsState; dispatch: (action: WindowAction) => void; open: (kind: WindowKind, params?: Record<string, string>) => void }`
- 반환·예외: 창 상태와 조작 함수. `WindowManager` 밖에서 부르면 던진다.
- 요구사항: FR-6, FR-10 ~ FR-13, FR-18
