## 7. CI

CI는 GitHub Actions다. fixture 콘텐츠로 빌드하고 테스트만 한다. 시크릿이 없고 배포하지 않는다. 배포는 운영자가 서버에서 `deploy` 명령으로 한다 (SDD 11).

| 브랜치 | 어디서 따서 | 어디로 | CI |
| --- | --- | --- | --- |
| 작업 브랜치 (`feat/…`, `fix/…`, `docs/…`) | `main` | `main` (PR) | PR마다 7.1의 작업 전부 |
| `main` | | 서버 (운영자가 손으로 `deploy`) | push마다 7.1의 작업 전부. 배포 작업은 없다. 문서는 `docs-sync` 워크플로가 따로 빌드한다 |

### 7.1 작업

워크플로 파일은 `.github/workflows/ci.yml` 하나다. 작업마다 Node.js 24(서버와 같은 LTS, SDD 12.1)를 깔고 `npm ci`를 돈다.

`next build`는 PR 한 번에 세 번만 한다. `build` 작업이 기본 빌드(가짜 beacon token, 광고 설정 값 없음)를 한 번 하고 결과물(`.next`와 빌드가 `public/` 아래에 만든 파일)을 artifact로 올린다. `e2e`의 엔진 셋은 그 artifact를 받아 `next start`만 띄운다. 따로 빌드하는 것은 `ads`의 광고 빌드와 `lighthouse`의 측정 빌드 둘뿐이다. 가짜 GA4 측정 ID는 광고 빌드에 같이 넣어 빌드를 늘리지 않는다 (1.2). 엔진마다 빌드하면 일곱 번이 된다. 빌드 한 번과 작업마다 걸리는 시간은 아직 안 쟀다. `static`, `unit`, `build`, `ads`, `lighthouse`는 같이 돌고 `e2e`는 `build`를 기다린다.

1. `static`: `npm run lint`, `npm run typecheck`, `npm run check:test-names` (NFR-23), `npm run check:trace`, `npm run check:strings` (NFR-32), `npm run check:assets` (NFR-22), `npm run check:collected` (DR-17), `npm run check:repo` (NFR-11의 내부 주소 패턴), gitleaks (NFR-11의 시크릿). gitleaks는 PR에서 그 PR의 커밋 범위를, `main` push에서 전체 이력을 본다. 이 작업의 checkout은 `fetch-depth: 0`이다. 검사 방법과 패턴으로 못 잡는 것은 3.8에 있다.
2. `unit`: `npm test`. 단위 테스트와 화면(컴포넌트) 테스트다.
3. `build`: `npm run test:build`. fixture로 기본 빌드를 하고 `next start`를 띄워 3.1 ~ 3.5와 5.1의 UC-9, UC-13을 돈다. 이어서 `npm run test:deploy`로 3.7을 돈다. 빌드 결과물을 artifact로 올린다. 이 작업은 콘텐츠 폴더가 없는 환경에서 도는 것 자체가 NFR-25의 측정이다.
4. `e2e`: 엔진 셋(chromium, firefox, webkit)의 matrix다. `build`의 artifact를 받아 `next start`를 띄우고 `npm run test:screen`과 `npm run test:e2e`를 돈다. 다시 빌드하지 않는다. axe 검사(NFR-14, NFR-16)와 CSP 위반 이벤트 검사(NFR-10)가 여기 들어 있다. 실패하면 Playwright의 trace와 화면 캡처를 artifact로 올린다.
5. `ads`: `npm run test:ads`. 가짜 광고 설정 값과 가짜 GA4 측정 ID를 준 빌드에서 3.6, 4.2의 광고·개인정보 동의·GA4 행과 NFR-30 행, 5.1의 UC-15를 chromium으로 돈다. 광고나 GA4가 있어야 하는 행은 동의를 수락한 상태로 시작한다 (1.2).
6. `lighthouse`: `npm run test:lighthouse`. `NEXT_PUBLIC_CF_BEACON_TOKEN`, 광고 설정 값, GA4 측정 ID를 주지 않은 측정 빌드를 따로 한다. Lighthouse CLI는 Playwright처럼 요청을 가로채지 못해서, 가짜 token이 든 기본 빌드를 재면 실제 Cloudflare의 beacon script를 받아 온다. token이 없으면 beacon script가 HTML에 들어가지 않으므로 (SDD 4.8.8) 외부 요청이 없다. `--blocked-url-patterns`로 막는 방법은 쓰지 않는다. 막을 출처 목록을 CSP와 따로 관리해야 하기 때문이다. 이 빌드의 fixture 글 주소 3개의 모바일 Performance 점수 중앙값을 찍고 보고서를 artifact로 올린다 (NFR-1). 실제 사이트에는 beacon이 있으므로 그 무게가 든 점수는 8절 12가 실제 주소로 잰다. 통과 기준으로 쓰지 않는다. GitHub의 공용 runner는 실행마다 성능이 달라 같은 코드의 점수가 흔들리기 때문이다. 80점 판정은 8절에서 실제 주소로 한다.

공통 규칙.

- 워크플로의 권한은 `contents: read`뿐이다. 시크릿을 쓰지 않으므로 fork에서 온 PR도 같은 작업을 돈다.
- 남이 만든 action은 commit SHA로 고정한다. tag는 주인이 옮길 수 있어, 옮겨진 tag가 CI에서 다른 코드를 돌릴 수 있다.
- 테스트가 외부로 요청을 보내지 않으므로 (1.2) CI의 결과는 외부 서비스 상태와 무관하다. 외부로 나가는 것은 `npm ci`, Playwright 브라우저 내려받기, gitleaks 실행 파일 내려받기뿐이다.
- 문서만 바뀐 PR에서 작업을 건너뛰는 설정은 두지 않는다. 필수 검사가 건너뛴 상태로 남으면 merge가 막힌다. 작업마다 걸리는 시간은 아직 안 쟀다. 구현 뒤에 재고, 길면 그때 줄이는 방법을 정한다.
- `docs-sync` 워크플로는 이 문서의 범위가 아니다. Drive 폴더와 Google Docs가 생기기 전까지 HTML만 빌드한다 (SPMP 8.2). (2026-11-29 변경. Docs가 생겼다. `docs/specs/`, `docs/images/`, `.github/google-docs.json`을 건드린 push가 `main`에 들어갈 때마다 Docs를 덮어쓴다. 위 줄은 옛 상태로 남긴다)

### 7.2 필수 검사

- `main`의 브랜치 보호에 필수 check로 거는 것: `static`, `unit`, `build`, `e2e`(엔진 셋 전부), `ads`. lint, type check, 테스트가 이 다섯에 들어 있다 (NFR-24).
- `lighthouse`는 필수가 아니다.
- 브랜치 보호는 레포 설정이라 개발자 계정으로 건다. 아직 걸지 않았다. 워크플로 파일이 `main`에 들어가 check 이름이 생긴 뒤에 건다. 걸린 뒤 NFR-24의 확인은 `gh api repos/<owner>/<repo>/branches/main/protection`의 필수 check 목록이 위 다섯과 같은지다 (8절).
- `main`에 직접 push하지 않는다. 문서 PR도 같은 검사를 거친다.
