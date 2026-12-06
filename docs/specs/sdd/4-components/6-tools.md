### 4.6 도구 창 (FR-92 ~ FR-101, FR-158 ~ FR-161)

| 항목 | 내용 |
| --- | --- |
| 책임 | RSS 구독 창, 프로필 창, 플레이그라운드 창을 그린다 |
| 제공 인터페이스 | 주소 `/<locale>/rss/`, `/<locale>/about/`, `/<locale>/playground/`, `/<locale>/playground/<lang>/`. FR-92 ~ FR-101, FR-158 ~ FR-161. 사용사례: UC-7, UC-8 |
| 의존 | 창 관리자, 셸(`ShellData.feeds`), 주소와 검색 색인(피드 주소) |
| 구현 모듈 | `src/features/rss/`, `src/features/profile/`, `src/features/playground/`, `src/data/profile.ts`, `src/data/playground.ts`, `public/static/playground/` |

#### 4.6.1 구성

세 창 모두 client 창이다. 주소로 직접 들어오면 정적 페이지가 셸을 주고 창 관리자가 그 창을 최대화로 연다 (FR-101, FR-158 ~ FR-160). `/<locale>/playground/<lang>/`의 `<lang>`은 `sql`, `html`, `javascript`, `python`, `c`, `cpp` 여섯 개만 빌드 때 만들고 그 밖의 값은 404다.

#### 4.6.2 RSS 구독 창 (FR-92 ~ FR-94)

- 경로: 시작 메뉴 "RSS 구독", `/<locale>/rss/`.
- 입력: `ShellData.feeds` (전체 피드 두 언어, 현재 언어의 카테고리별 피드).
- 처리: 피드 목록을 그린다. 피드를 고르면 그 피드 XML을 `fetch`로 받아 `DOMParser`로 읽고 최근 항목 5개를 미리보기로 그린다 (FR-94). 미리보기용 데이터 파일을 따로 만들지 않으므로 미리보기와 실제 피드가 어긋날 수 없다.
- 응답: 피드마다 이름, 주소, "주소 복사" 버튼. 복사는 `navigator.clipboard.writeText`에 절대 주소를 넣는다 (FR-93). 절대 주소의 앞부분은 브라우저의 `location.origin`이다. 서버 HTML에는 origin이 없으므로 경로만 그리고, 브라우저가 이어받으면 절대 주소로 바뀐다. 빌드 때 `SITE_URL`을 넣으면 시험용 hostname과 로컬에서 보이는 주소가 그 host의 피드와 달라진다 (Claude 결정, 2026-11-30). 피드는 처음 고를 때 한 번 받고, 같은 피드를 다시 고르면 받아 둔 미리보기를 그린다. 실패한 피드는 다시 고르거나 "다시 시도"를 누르면 다시 받는다 (Claude 결정, 2026-11-30). 미리보기 글 링크는 피드의 `<link>` 그대로다.
- 오류: 피드를 못 받으면 미리보기 자리에 "받아 오지 못했어요"를 그린다.

#### 4.6.3 프로필 창 (FR-95, FR-96)

- 경로: 바탕화면 아이콘, 작업 표시줄 "프로필", `/<locale>/about/`.
- 입력: `src/data/profile.ts`의 언어별 내용(소개, 관심 분야, 보유 기술, 연락 링크).
- 처리: 탭 네 개 중 고른 탭의 내용만 그린다 (FR-95). 탭은 `role="tablist"`와 `button`이다 (NFR-14). 왼쪽·오른쪽 화살표, Home, End로 탭을 옮긴다. 탭 위에 로고(`public/logo.png`), 이름(GitHub ID), 한 줄 소속을 그린다 (Claude 결정, 2026-11-30).
- 내용 출처: 옛 블로그의 작성자 페이지(`data/authors`, seren-wib/profile-sync가 쓴다)의 공개 내용을 옮긴다. 이름은 실명 대신 GitHub ID를 쓰고, 방문자에게 보이는 글자이므로 "노트북"은 쓰지 않는다 (DR-9) (Claude 결정, 2026-11-30).
- `src/data/profile.ts`는 한국어 내용이 들어 있어 `scripts/check-strings.ts`의 검사 제외 목록에 한 줄로 들어간다. 글과 같은 콘텐츠이지 화면 문자열이 아니다 (NFR-32, 4.2) (Claude 결정, 2026-11-30).
- 응답: 연락 탭은 GitHub, LinkedIn, 이메일, RSS, 포트폴리오 링크 다섯 개다 (FR-96). 이메일은 `mailto:`, RSS는 그 언어의 전체 피드 주소(`/feed.xml`, `/en/feed.xml`)다 (Claude 결정, 2026-11-30). 포트폴리오는 두 언어 모두 한국어 글 `/kr/blog/portfolio/projects/portfolio/`를 가리킨다. 영어 글이 아직 없다 (Claude 결정, 2026-12-06). 같은 링크가 탭 줄 끝에도 탭과 같은 모양으로 있다. 연락 탭까지 눌러야 보이면 방문자가 못 찾아서(유성 지시, 2026-12-06), `tablist` 밖에 둔 `<a>`로 그려 탭 수(FR-95)는 그대로 넷이다 (Claude 결정, 2026-12-07).
- 오류: 해당 없음.
- 프로필 내용은 콘텐츠 폴더가 아니라 레포에 둔다. 글과 달리 형식이 정해진 짧은 데이터이고 화면 구조(탭)와 같이 바뀐다.

#### 4.6.4 플레이그라운드 창 (FR-97 ~ FR-100, FR-159, FR-161)

- 경로: 바탕화면 아이콘, 작업 표시줄, `/<locale>/playground/`, `/<locale>/playground/<lang>/`.
- 입력: 언어, 편집기의 코드.
- 처리: 언어를 고르면 편집기 내용을 `src/data/playground.ts`의 그 언어 예시 코드로 바꾸고 플레이그라운드 창이 지금 주소의 주인이면 주소를 `history.replaceState`로 `/<locale>/playground/<lang>/`로 맞춘다. 주인이 아니면 주소를 건드리지 않는다 (FR-97, FR-159, 4.1.2의 주소 규칙. 2026-11-29 변경). "실행"은 언어별 실행기를 부른다 (FR-98). "초기화"는 예시 코드로 되돌린다 (FR-99).
- 응답: 결과 칸에 출력이나 오류 글자를 보여준다. C나 C++을 고르면 "코드가 Compiler Explorer(godbolt.org)로 전송됩니다" 안내를 편집기 위에 보여준다 (FR-161).
- 오류: 실행기가 던진 오류와 Compiler Explorer의 실패 응답은 결과 칸에 글자로 보여준다. 10초 넘게 도는 실행은 멈춘다.

실행기는 언어마다 하나이고 인터페이스가 같다. 옛 블로그의 `components/playground/runners.ts`를 옮긴다.

```ts
type RunResult = { stdout: string; stderr: string; html?: string };
type Runner = (code: string, signal: AbortSignal) => Promise<RunResult>;
```

| 언어 | 실행 방법 | 엔진을 받는 때 | 밖으로 나가는 요청 |
| --- | --- | --- | --- |
| SQL | sql.js (WebAssembly SQLite) | 처음 실행할 때 `/static/playground/`에서 | 없음 |
| HTML | `sandbox` 속성을 건 `iframe`의 `srcdoc` | 받을 것 없음 | 없음 |
| JavaScript | `sandbox="allow-scripts"` `iframe` 안에서 돌리고 `postMessage`로 출력을 받는다 | 받을 것 없음 | 없음 |
| Python | Pyodide를 Web Worker에서 | 처음 실행할 때 `/static/playground/`에서 | 없음 |
| C, C++ | `https://godbolt.org/api/compiler/<id>/compile`에 POST | 받을 것 없음 | godbolt.org (NFR-12) |

- 편집기(CodeMirror)와 실행 엔진은 플레이그라운드 창 컴포넌트를 `next/dynamic`으로 나눠서 창을 열 때 받는다. 홈을 여는 동안에는 받지 않는다 (FR-100).
- sql.js와 Pyodide 파일은 CDN이 아니라 이 사이트(`/static/playground/`)에서 준다. CSP 출처가 늘지 않는다 (NFR-10).
- 글 안의 `SqlPlayground`, `SortVisualizer`(FR-67)는 같은 실행기를 쓴다.
- 구현 세부 (2026-11-30 추가) (Claude Opus 5.5 결정, 2026-11-30):
  - 엔진 파일은 레포에 넣지 않는다. 빌드의 `copy-playground` 단계(4.7.1)가 `node_modules`에서 `public/static/playground/sql.js-<버전>/`(`sql-wasm.js`, `sql-wasm.wasm`, 735,818 bytes)과 `pyodide-<버전>/`(핵심 파일 5개, 패키지 없음, 13,531,207 bytes)로 복사하고, image는 `public/`째 받는다. 표준 라이브러리 밖 패키지를 import하는 Python 코드는 실패한다. 버린 것: 엔진을 레포에 커밋하기 (14 MB 바이너리가 버전마다 history에 남는다).
  - SQL도 Python처럼 Web Worker에서 돈다. 10초 제한에 걸리면 worker를 끝내고 다음 실행이 새로 띄운다. 메인 스레드에서 돌리면 끝나지 않는 재귀 CTE를 멈출 수 없다.
  - JavaScript는 `srcdoc`에 코드를 inline module script로 넣는다. `srcdoc`은 페이지 CSP를 물려받고 CSP에 `'unsafe-eval'`이 없어서 `eval`, `new Function`을 쓸 수 없다. HTML 결과 `iframe`은 `sandbox="allow-scripts"`이다 (`allow-same-origin` 없이 opaque origin).
  - 언어를 바꿀 때 주소는 `history.replaceState`로 바꾸고 창 상태의 path도 `open` action으로 같이 바꾼다. 그래서 뒤로 가기가 그 창을 닫는다 (FR-34).
  - `SortVisualizer`는 C, Python, JavaScript 셋으로 돈다. `algorithm`은 `heap-sort`(`heap`도 받는다), `insertion-sort`, `sequential-search`, `sorted-sequential-search`, `binary-search`이다 (2026-12-03 변경. 이전에는 `heap-sort` 하나였다). `SqlPlayground`는 옛 글의 `lang` prop을 무시하고 셸의 언어를 쓴다.

#### 4.6.5 시퀀스

C나 C++ 코드 실행 (UC-8, FR-98, FR-161, NFR-12). 2026-11-29 추가.

```mermaid
sequenceDiagram
  participant V as 방문자
  participant P as PlaygroundWindow
  participant R as C 실행기
  participant G as Compiler Explorer
  V->>P: C를 고른다
  P-->>V: 전송 안내 한 줄
  V->>P: 실행
  P->>R: run(code, signal)
  R->>G: POST /api/compiler/<id>/compile (코드, 실행 옵션)
  alt 10초 안에 응답
    G-->>R: 컴파일 결과와 실행 출력
    R-->>P: stdout, stderr
    P-->>V: 결과 칸에 출력
  else 시간 초과나 실패 응답
    R-->>P: 오류 글자
    P-->>V: 결과 칸에 오류
  end
```

RSS 구독 창의 미리보기 (UC-7, FR-94).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant W as RssWindow
  participant E as Cloudflare edge
  V->>W: 피드를 고른다
  W->>E: GET /tags/<tag>/feed.xml
  E-->>W: RSS XML (cache 또는 서버)
  W->>W: parseFeed(xml, 5)
  W-->>V: 최근 글 5개
```
