## 1. 테스트 전략

구현은 TDD로 한다. 변경마다 실패하는 테스트를 먼저 쓰고, 그다음 코드를 쓰고, 마지막에 정리한다. 커밋도 같은 순서다: `test:` → `feat:` → `refactor:`. 테스트 없는 구현 커밋은 없다 (SPMP 3).

테스트 이름은 확인하는 요구사항 ID로 시작한다 (NFR-23). 예: `FR-171 collectErrors reports both file paths for a duplicate slug`. 한 테스트가 여러 요구사항을 보면 ID를 쉼표로 잇는다. 이름은 영어로 쓴다. 코드, 커밋, PR 본문이 영어이기 때문이다. PR 본문은 그 PR이 다룬 ID를 적는다.

SDD는 테스트할 수 있는 자리를 정해 두었다. 순수 함수(reducer, 거르기와 정렬, 검색, 장면 계산, 생성 함수, 점검 판정 규칙의 `isPageRequest`, 콘텐츠 hash)는 단위 테스트가, 시각에 걸린 것은 가짜 시계가, 콘텐츠에 걸린 것은 fixture가, 빌드 Job과 cluster에 걸린 것은 가짜 명령과 seren-infra 레포의 manifest가 맡는다. (2026-11-30 변경. 이전에는 순수 함수에 "Worker의 `handle`"이 있었다. 점검 Worker는 seren-infra로 옮겼다) 이 문서는 그 자리에 도구와 계층을 붙인다. 도구를 고른 이유는 SDD 12.1 "테스트 도구"에 있다.

### 1.1 계층

DB가 없다. "DB" 열은 그 계층이 읽는 콘텐츠와 빌드 결과로 읽는다.

| 계층 | 도구 | 대상 | DB | 속도 |
| --- | --- | --- | --- | --- |
| 단위 | Vitest (Node 환경) | 순수 함수와 모듈 함수: `src/content/`, `src/windows/reducer.ts`와 `url.ts`, `src/shell/`의 함수, `src/scene/`, `src/features/`의 함수, `src/seo/`, `src/redirects/`, `src/proxy.ts`, `next.config.ts`의 헤더 함수, `src/maintenance/`, `deploy/build/`의 `.mjs`, `deploy/purge-and-warm.mjs`, `scripts/check-contract.ts`와 `scripts/check-edge.ts`의 대조 함수 (2026-11-30 변경. 이전에는 끝이 `workers/maintenance/`의 함수였다) | fixture 콘텐츠나 테스트 안에서 만든 값 | 아직 안 쟀다 |
| 통합 (빌드 파이프라인) | Vitest (Node 환경) + `npm run build` + `next start` | 콘텐츠 검사, 생성 단계, `next build`의 결과물: HTML, 피드, 사이트맵, 데이터 파일, redirect, 응답 헤더 | fixture 콘텐츠로 한 빌드 한 벌 | 아직 안 쟀다 |
| 통합 (빌드 Job script) (2026-11-30 변경. 이전에는 "통합 (배포 명령)", 대상 `deploy/deploy.sh`, DB 열 "임시 배포 루트"였다) | Vitest (Node 환경) + 가짜 명령 | `deploy/build/`의 단계 script와 `deploy/build.sh`의 순서와 실패 처리 (SDD 4.9.2) | 임시 작업 폴더, fixture를 복사한 임시 콘텐츠 폴더, 임시 git 저장소 | 아직 안 쟀다 |
| 통합 (container image) (2026-11-30 추가) | Vitest (Node 환경) + Docker(`docker buildx build`, `docker run`) | `Dockerfile`로 만든 image를 container로 띄운 응답, port, Node.js 버전, layer 안의 시크릿, stdout (SDD 4.9.1) | 빌드 파이프라인 계층의 fixture 빌드 결과를 담은 image 한 벌 | 아직 안 쟀다 |
| 통합 (contract 대조) (2026-11-30 추가) | Vitest (Node 환경) + seren-infra 레포 checkout | `scripts/check-contract.ts`, 빌드 Job과 Deployment manifest의 값, seren-infra의 백업 검사 script (SDD 4.9.7, 4.9.11) | seren-infra 레포 `main`의 `projects/kibotos-blog/`, fixture 콘텐츠 폴더 | 아직 안 쟀다 |
| 화면 (컴포넌트) | Vitest (jsdom 환경) + React Testing Library | 컴포넌트 하나나 창 하나의 조작과 표시. 배치와 픽셀이 필요 없는 것 | 테스트 안에서 만든 값, 가짜 `fetch` | 아직 안 쟀다 |
| 화면 (브라우저) | Playwright | 배치, CSS, Canvas 픽셀, 클립보드, 요청 건수, 브라우저 저장소처럼 실제 브라우저가 필요한 것 | fixture 빌드를 띄운 `next start` | 아직 안 쟀다 |
| 종단 | Playwright (chromium, firefox, webkit) + axe | 사용사례 UC-1 ~ UC-15의 흐름, 접근성, 폭, JavaScript 끔, CSP 위반 이벤트 | fixture 빌드를 띄운 `next start` | 아직 안 쟀다 |
| 정적 검사 | ESLint, `tsc --noEmit`, gitleaks, 레포의 검사 스크립트 | lint, 타입, 시크릿과 내부 주소, 테스트 이름, 문자열 사전, 자산 목록 | 레포 파일 | 아직 안 쟀다 |
| 성능 측정 | Lighthouse CLI | 글 주소 3개의 모바일 Performance 점수 (NFR-1) | fixture 빌드, 리허설에서는 실제 주소 | 아직 안 쟀다 |
| 손으로 하는 확인 | 리허설 도구(`tools/rehearsal/`), `curl`, `kubectl`(seren-infra의 운영 접근 경로), Argo CD, 대시보드 | 실제 cluster의 빌드 Job과 블로그 Pod, Cloudflare, 실제 콘텐츠가 있어야 하는 것 (8절) (2026-11-30 변경. 이전에는 "실제 서버") | 실제 콘텐츠 폴더 | 해당 없음 |

도구 한 줄 설명.

- Vitest: 테스트 실행기다. 테스트 파일을 찾아 돌리고 가짜 타이머와 가짜 함수를 준다.
- React Testing Library: 컴포넌트를 가짜 DOM에 그리고 버튼 이름이나 글자로 요소를 찾아 누르는 도구다. jsdom은 Node.js 안에서 도는 가짜 DOM이다.
- Playwright: 실제 브라우저 엔진 세 개를 코드로 모는 도구다. 요청을 가로채고, 시계를 멈추고, 화면 폭과 시간대를 바꿀 수 있다.
- axe: 접근성 규칙(이름과 역할, 명암비 등)을 화면에 돌려 위반 목록을 내는 검사기다. `@axe-core/playwright`로 Playwright 안에서 돈다.
- Lighthouse CLI: 페이지를 열어 성능 점수를 재는 Google의 도구다.
- gitleaks: 커밋 내용에서 토큰과 키 모양의 문자열을 찾는 도구다. 폴더를 주면 파일 내용에서도 찾는다. image layer를 풀어 놓은 폴더에도 같은 규칙으로 돈다 (NFR-42, 2026-11-30 추가).
- Docker Buildx: `Dockerfile`로 image를 만드는 Docker의 build 명령이다. 빌드 Job의 BuildKit과 같은 builder라 CI의 결과가 cluster의 결과와 같다 (SDD 12.1). (2026-11-30 추가)
- 가짜 `kubectl`, `crane`, `buildctl`: 부른 인자를 파일에 적고 테스트가 정한 출력과 종료 코드를 주는 shell script다. `kubectl`은 Kubernetes 명령, `crane`은 registry의 image와 tag를 읽는 명령, `buildctl`은 BuildKit의 build 명령이다. (2026-11-30 추가)

테스트 폴더는 계층마다 하나다.

```
tests/
  unit/          # 단위. *.test.ts
  build/         # 통합(빌드 파이프라인). *.test.ts
  deploy/        # 통합(빌드 Job script, container image, contract 대조). *.test.ts는 가짜 명령, *.image.test.ts는 Docker, *.contract.test.ts는 seren-infra checkout을 쓴다. Linux에서만 돈다 (2026-11-30 변경. 이전에는 배포 명령만)
  components/    # 화면(컴포넌트). *.test.tsx
  screen/        # 화면(브라우저). *.spec.ts
  e2e/           # 종단. *.spec.ts
  fixtures/content/   # 테스트용 콘텐츠 폴더 (NFR-25)
  fixtures/legacy/    # 옛 블로그에서 옮긴 대조용 파일: ads.txt 사본, redirect 표본 주소 표
  fixtures/contract/  # check-contract와 check-edge의 단위 테스트용 manifest, values, Cloudflare API 응답 (2026-11-30 추가)
scripts/         # 빌드 단계 스크립트(SDD 2.1)와 레포 검사 스크립트: check-test-names, check-trace, check-strings, check-assets, check-collected, check-repo, check-contract, check-edge (2026-11-30 변경. 끝의 둘을 더했다)
tools/
  rehearsal/     # 8절의 리허설 도구
```

### 1.2 원칙

- 테스트에서 외부 호출 없음. 가짜로 두는 것은 다음과 같다.

| 외부 서비스 | 가짜로 두는 방법 | 요구사항 |
| --- | --- | --- |
| giscus (`giscus.app`) | Playwright가 그 출처의 요청을 가로채 빈 문서를 준다. 테스트는 요청의 query(repo, 찾는 낱말, 테마)를 본다 | FR-72, FR-73, FR-111 |
| Compiler Explorer (`godbolt.org`) | 단위와 컴포넌트는 가짜 `fetch`, 브라우저 테스트는 요청 가로채기로 정해 둔 응답을 준다 | FR-98, NFR-12 |
| Cloudflare Web Analytics (`static.cloudflareinsights.com`, `cloudflareinsights.com`) | 빌드에 가짜 token을 준다. beacon script 요청을 가로채, 문서를 열 때와 `history.pushState`가 불릴 때 보고 요청을 한 건씩 보내는 대역 script를 준다. 테스트는 보고 요청 건수를 센다. 동의와 무관하게 돌고, GA4가 들어온 뒤에도 같이 돈다 (SDD 4.10.13) | FR-175, NFR-30 |
| AdSense (`pagead2.googlesyndication.com`) | 가짜 게시자 ID와 광고 단위 ID를 준 빌드에서 그 출처의 요청을 가로채 대역 script를 준다. 대역은 `window.adsbygoogle.push`가 불린 횟수를 센다. 테스트는 그 출처로 나간 요청의 건수와 `push` 횟수를 본다. 광고가 그려져야 하는 테스트는 동의를 수락한 상태로 시작한다 (아래). 실제 광고는 오지 않는다 | FR-149, FR-230, FR-231, FR-259 |
| Google Analytics 4 (`www.googletagmanager.com`, `*.google-analytics.com`) | 가짜 측정 ID를 준 빌드에서 gtag script 요청을 가로채 빈 script를 준다. 테스트는 그 요청의 건수와, 사이트가 `gtag()`로 넣은 `window.dataLayer` 항목(`js`, `config`, 글 창의 `scroll` 이벤트)을 본다. 실제 gtag script가 하는 일(화면 조회 세기, 자동 측정, 쿠키 쓰기, 수집 주소로 보내기)은 빈 script에서 일어나지 않으므로 FR-264와 FR-267은 8절 25가 실제 속성으로 본다 | FR-260, FR-263, FR-265, FR-266, FR-271 |
| Cloudflare API (cache 비우기) | `deploy/purge-and-warm.mjs`의 테스트에서 가짜 `fetch`로 부른 주소, method, 순서만 기록하고 테스트가 정한 응답을 준다 (2026-11-30 변경. 이전에는 배포 명령 테스트에서 `curl`을 가짜 명령으로 바꿨다) | FR-277 |
| Cloudflare API (zone 규칙 읽기) (2026-11-30 추가) | `scripts/check-edge.ts`의 테스트에서 `tests/fixtures/contract/`의 API 응답 파일을 가짜 `fetch`로 준다. 실제 zone 대조는 zone 읽기 token이 필요해 8절에서 운영자가 돌린다 (SDD 4.9.3) | FR-287 |
| Kubernetes API, GHCR, BuildKit (2026-11-30 추가) | 빌드 Job script 테스트에서 `PATH` 앞에 가짜 `kubectl`, `crane`, `buildctl`을 둔다. 실제 cluster와 registry는 8절이 본다 | FR-141, FR-274, FR-275, FR-276, NFR-6 |
| (2026-11-30 삭제, seren-infra로 이동) 점검 화면 Worker가 부르는 원래 경로 | 이전에는 `handle(request, fetchOrigin)`의 `fetchOrigin`에 가짜 응답을 넣었다. 점검 Worker와 그 테스트는 seren-infra 레포에 있다 | |

- 가짜로 본 것은 가짜가 흉내 낸 만큼만 확인된 것이다. 실제 서비스에서의 동작은 8절 리허설이 본다. 어느 요구사항이 리허설까지 가야 닫히는지는 9절에 표시한다.
- 테스트 DB와 운영 DB를 맞추는 방법: DB가 없다. 대신 콘텐츠를 맞춘다. `tests/fixtures/content/`는 cluster의 콘텐츠 폴더와 같은 구조이고 (SDD 2.2. 2026-11-30 변경. 이전에는 "서버 콘텐츠 폴더"), 테스트와 CI는 `CONTENT_DIR=tests/fixtures/content`를 명시해서만 돈다 (NFR-25). 기본값은 없다. 실제 콘텐츠(글 209편)로만 드러나는 것은 리허설에서 본다.
- 깨진 콘텐츠(필수 값 없음, slug 중복, 없는 용어 slug, 틀린 공지 종류)는 fixture 폴더에 두지 않는다. 테스트가 fixture 폴더를 임시 폴더로 복사한 뒤 깨진 파일 하나를 더해 쓴다. fixture 폴더 자체는 언제나 빌드에 성공한다.
- 개수가 많이 필요한 검증(글 120개, 검색 결과 60건)은 컴포넌트 테스트가 테스트 안에서 값을 만들어 쓴다. fixture 폴더에 글 120편을 두지 않는다.
- 시간은 가짜 타이머. 단위와 컴포넌트는 Vitest의 가짜 타이머(`vi.useFakeTimers`, `vi.setSystemTime`), 브라우저는 Playwright의 clock을 쓴다. 대상은 트레이의 날짜와 시각(FR-14, FR-15), NEW! 표시(FR-147), 바탕 장면의 빛 효과(FR-180 ~ FR-183), 안 읽은 공지의 30일(FR-201), 부팅 화면의 1.5초(FR-209)다. 시간대는 Playwright의 `timezoneId`로 바꾼다 (FR-196).
- 시크릿은 가짜 값만. CI에는 시크릿이 없다 (SDD 10). 테스트 빌드가 받는 값은 가짜 beacon token과 가짜 광고 설정 값뿐이고 둘 다 공개 값의 자리다.
- 광고와 GA4 테스트는 빌드 두 벌로 돈다 (SDD 10). 기본 빌드는 광고 설정 값과 GA4 측정 ID가 없고, 광고 빌드는 가짜 광고 설정 값과 가짜 `NEXT_PUBLIC_GA_MEASUREMENT_ID`를 같이 준다. 측정 ID용 빌드를 따로 두지 않는 것은 CI의 빌드 횟수를 셋으로 지키기 위해서다 (7.1). 그래서 "광고만 있고 GA4는 없는 빌드"와 그 반대는 빌드로 확인하지 않고, 두 값이 서로 독립인 것은 `contentSecurityPolicy`의 단위 테스트(2.5)와 컴포넌트 테스트(4.1)가 본다. 기본 빌드가 전환 때의 운영 상태와 같다.
- 동의 상태는 테스트가 정해서 시작한다. 기본값은 거부다. 모든 테스트가 `addInitScript`로 페이지가 뜨기 전에 localStorage `consent`에 `{ choice: 'rejected', date }`를 넣는다. 날짜는 테스트의 가짜 시계 기준 오늘이다(1년이 지나면 FR-270이 카드를 다시 띄운다). 동의 카드가 떠 있으면 카드가 클릭을 가로채고 화면 캡처에 찍히기 때문이다. 저장소를 비운 채 시작하는 것은 동의 카드를 보는 행(FR-255 ~ FR-258, FR-261, FR-262, FR-270, UC-15)뿐이다. `AdSlot`과 `Ga4`는 동의가 `accepted`일 때만 일하므로 (FR-259, FR-260), 광고나 GA4가 있어야 하는 행은 `accepted`를 넣고 시작한다. 저장소의 키를 세는 행(NFR-30, 6.5의 키)은 `consent` 키가 미리 들어 있다는 것을 감안한다.
- 클립보드는 세 엔진의 권한 모델이 달라, 페이지가 뜨기 전에 `navigator.clipboard.writeText`를 기록 함수로 바꿔 넣고 부른 값을 본다 (FR-63, FR-93, FR-218).
- 코드 coverage 수치는 목표로 두지 않는다. 추적 기준은 요구사항 ID다. 테스트 행이 없는 요구사항과 요구사항 ID가 없는 테스트가 gap이고, 스크립트가 둘 다 센다 (1.5).
- 측정값이 목표인 요구사항(NFR-1, NFR-2, NFR-3, NFR-5, NFR-34)의 수치는 구현 전에 잡은 값이다 (SRS 7.2). 잰 값은 9절에 적는다. (2026-11-30 변경. 이전에는 NFR-33과 NFR-38도 있었다. NFR-33은 seren-infra로 옮겼고 NFR-38은 지웠다)
- seren-infra와 나누는 기준 (2026-11-30 추가): 블로그 요구사항이라도 이 문서는 블로그 주소, 블로그 image, 블로그 레포, 블로그 namespace의 Pod와 Job에서 잴 수 있는 것만 시험한다. 노드 drain, Gateway가 backend 없을 때 내는 응답, Tunnel 끊김, 공용 점검 Worker의 응답, 백업 실행과 alert는 seren-infra STP가 본다. seren-infra로 옮긴 요구사항(FR-232 ~ FR-236, NFR-9, NFR-33)의 옛 테스트 행은 "seren-infra STP로 이동"으로 표시하고 지우지 않는다.
- contract 대조는 seren-infra 레포를 읽는다 (2026-11-30 추가). seren-infra는 public 레포라 token 없이 checkout한다. 대조 대상은 그 레포 `main`의 `projects/kibotos-blog/`이고, 블로그 레포에는 그 manifest의 사본을 두지 않는다. 사본을 두면 두 레포가 어긋나도 대조가 통과하기 때문이다. 단위 테스트는 `tests/fixtures/contract/`의 작은 manifest로 대조 함수만 본다.

### 1.3 명령

`CONTENT_DIR=tests/fixtures/content`를 넣어 주는 것은 `test:`로 시작하는 script뿐이다. `build`, `check:content`, `generate`는 `CONTENT_DIR`을 넣지 않고 환경에 있는 값을 그대로 쓴다. 값이 없으면 실패한다. 이 셋이 fixture를 기본값으로 가지면 "`CONTENT_DIR` 없이 실패한다"는 테스트(3.1의 NFR-25 행)가 통과할 수 없고, 빌드 Job에서 환경 변수가 빠졌을 때 fixture로 빌드된 image가 나간다 (SDD 4.7.1. 2026-11-30 변경. 이전에는 "서버에서 환경 변수가 빠졌을 때 fixture로 빌드된 사이트가 나간다"). 빌드가 필요한 `test:` script는 자기가 `CONTENT_DIR`을 준 채로 `build`를 부른다. 로컬에서 `build`를 직접 돌릴 때는 `CONTENT_DIR`을 직접 준다. 이름은 구현 첫 PR에서 `package.json`에 넣는다.

| 명령 | 내용 |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:unit` | 단위 테스트 (`tests/unit/`) |
| `npm run test:components` | 화면(컴포넌트) 테스트 (`tests/components/`) |
| `npm test` | 위 둘을 같이 돈다 |
| `npm run check:content` | 콘텐츠 검사 (SDD 4.7.6). `CONTENT_DIR`을 넣지 않는다. 테스트가 임시 폴더를 가리켜 부르기도 한다 |
| `npm run generate` | 생성 단계만 돈다: 데이터 파일, 피드, 사이트맵, 공유 카드 이미지 (SDD 4.7.1). 테스트가 임시 폴더를 가리켜 부르기도 한다 |
| `npm run build` | 콘텐츠 검사 → 이미지 연결 → 생성 → `next build` (SDD 4.7.1). `CONTENT_DIR`을 넣지 않는다 |
| `npm run test:build` | 통합(빌드 파이프라인) 테스트. 빌드를 한 번 하고 `next start`를 띄운 뒤 돈다 |
| `npm run test:deploy` | 통합(빌드 Job script) 테스트. 가짜 명령을 쓰고 Linux에서만 돈다 (2026-11-30 변경. 이전에는 배포 명령 테스트) |
| `npm run test:image` (2026-11-30 추가) | 통합(container image) 테스트. `test:build`가 남긴 빌드 결과로 `Dockerfile`을 push 없이 빌드하고 container를 띄워 3.9를 돈다. Docker가 있는 Linux에서만 돈다 |
| `npm run test:contract` (2026-11-30 추가) | 통합(contract 대조) 테스트. `SEREN_INFRA_DIR`이 가리키는 seren-infra checkout으로 3.10을 돈다. 값이 없으면 실패한다 |
| `npm run check:contract` (2026-11-30 추가) | `scripts/check-contract.ts`. SDD 10 표의 env와 Secret 이름을 seren-infra checkout의 manifest와 대조한다 (FR-281, SDD 4.9.11) |
| `npm run check:edge` (2026-11-30 추가) | `scripts/check-edge.ts`. `deploy/cloudflare.yaml`을 Cloudflare API로 받은 블로그 hostname의 규칙과 대조한다 (FR-287). zone 읽기 token이 필요해 CI에서 돌지 않는다 |
| `npm run test:screen` | 화면(브라우저) 테스트. 기본은 chromium |
| `npm run test:e2e` | 종단 테스트. 기본은 chromium, `-- --project=all`이면 세 엔진 |
| `npm run test:ads` | 가짜 광고 설정 값과 가짜 GA4 측정 ID를 준 빌드에서 광고, 개인정보 동의, GA4 테스트만 돈다 |
| `npm run test:lighthouse` | beacon token과 광고 설정 값이 없는 측정 빌드를 띄우고 Lighthouse CLI로 fixture 글 주소 3개를 재어 중앙값을 찍는다 (NFR-1, 7.1) |
| `npm run check:test-names` | 요구사항 ID로 시작하지 않는 테스트 이름을 찾는다 (NFR-23) |
| `npm run check:trace` | SRS의 FR, NFR, DR마다 테스트나 이 문서의 리허설 행이 있는지 대조한다. DR은 1.5의 표에 적힌 것도 센다 |
| `npm run check:strings` | 사전 파일 밖 컴포넌트 소스의 한글 문자열을 TypeScript AST로 찾는다 (NFR-32, 3.8) |
| `npm run check:assets` | `docs/assets.md`와 `public/`의 그림, 글꼴, 커서 파일을 대조한다. 빌드가 만든 것은 뺀다 (NFR-22, 3.8) |
| `npm run check:collected` | CSP의 외부 출처마다 수집하는 데이터 목록(`src/data/privacy/collected.ts`)에 그 출처를 `origins`에 가진 도구의 줄이 있는지 본다 (DR-17, 3.8) |
| `npm run check:repo` | 레포 전체에서 사설 IP 대역과 tailnet 주소 패턴을 찾는다 (NFR-11, 3.8). 시크릿 검사는 gitleaks가 맡는다 |

### 1.4 fixture 콘텐츠

SRS 검증이 fixture에 기대하는 것을 모은 것이다. 구현 PR이 필요한 것부터 더한다.

| 넣을 것 | 쓰는 요구사항 |
| --- | --- |
| KR과 EN 글, 상위 카테고리 4개에 걸쳐. 번역본이 없는 KR 글 하나 | FR-3, FR-36, FR-103, FR-104, FR-122 |
| 같은 카테고리에 `ch2`와 `ch10`이 든 글 묶음 (장 순서) | FR-46, FR-50, FR-71 |
| `draft: true` 글, `aiGenerated: true` 글, tag의 글이 전부 AI 글인 tag | DR-5, FR-128, FR-166, FR-173, FR-174 |
| `level` 1, 2, 3인 글과 `level`이 없는 글, cs-fundamentals 아래의 학습 글 | FR-45, DR-7 |
| `lastmod`가 있는 글과 없는 글 | FR-58, FR-124 |
| 헤딩 여러 개, 코드 블록(파일 이름 있는 것 포함), 수식, 넓은 표, 이미지, 용어 링크, `SortVisualizer`와 `SqlPlayground`가 든 글 | FR-59 ~ FR-70, FR-157 |
| h2가 3개인 글 | FR-269 |
| 제목이 긴 글 | FR-56, FR-156, FR-224 |
| 글이 1편인 카테고리와 11편인 카테고리(EN), 글이 0편인 카테고리(트리에만 있음), 트리에 없는 폴더 | FR-188, FR-118, FR-140 |
| 용어사전 jsonl: `Tailscale`, `kubernetes`, 대소문자만 다른 `API`와 `api` 두 줄 | FR-79, FR-81, FR-86, FR-91 |
| 공지 3개 이상(점검과 업데이트, 점검 하나는 시작 `2026-12-01T02:00+09:00`과 끝 `2026-12-01T04:00+09:00`, 다른 하나는 시작 `2026-12-01T23:00+09:00`과 끝 `2026-12-02T01:00+09:00`). 공지가 0개인 경우는 컴포넌트 테스트가 빈 목록으로 본다 | FR-142, FR-196, FR-202, FR-204 |
| 옛 redirect 규칙 몇 개의 목적지가 되는 글 | FR-130 |

### 1.5 요구사항 대조

2026-11-30에 SRS의 FR-1 ~ FR-287과 NFR-1 ~ NFR-45(2026-11-30 같은 날 변경. 이전에는 NFR-44까지)를 이 문서의 테스트 표와 리허설 표(2 ~ 5절, 8절의 표 행)에서 스크립트로 찾았다. ID가 행에 글자 그대로 나오는지만 본 것이고, 범위 표기(`FR-1 ~ FR-20`) 안에 든 것은 세지 않았다. 2 ~ 4절의 테스트 행은 427개이고 이름이 요구사항 ID로 시작하지 않는 행은 0개다. 스크립트는 레포에 넣지 않은 일회용이고, 같은 규칙을 `check:trace`가 구현 첫 PR에서 갖는다. (2026-11-30 변경. 이전 문단은 "2026-11-29에 SRS의 FR-1 ~ FR-271과 NFR-1 ~ NFR-38을 이 문서의 테스트 표와 리허설 표(2 ~ 5절, 8절의 표 행)에서 스크립트로 찾았다. ID가 행에 글자 그대로 나오는지만 본 것이고, 범위 표기(`FR-1 ~ FR-20`) 안에 든 것은 세지 않았다. 2 ~ 4절의 테스트 행은 405개이고 이름이 요구사항 ID로 시작하지 않는 행은 0개다."였다)

| 종류 | SRS에 있는 수 | 표 행에 나오는 수 | 빠진 것 |
| --- | --- | --- | --- |
| FR | 277 (FR-1 ~ FR-287에서 삭제된 FR-227, FR-238 ~ FR-241과 seren-infra로 옮긴 FR-232 ~ FR-236을 뺀 수) | 277 | 없음 |
| NFR | 40 (NFR-1 ~ NFR-45에서 삭제된 NFR-36 ~ NFR-38과 seren-infra로 옮긴 NFR-9, NFR-33을 뺀 수) | 40 | 없음 |

(2026-11-30 변경. 이전 표는 FR 270, 270, 없음과 NFR 38, 38, 없음이었다) (2026-11-30 같은 날 다시 셈. 문서 사이 정리에서 NFR-45를 더한 뒤 같은 규칙의 일회용 스크립트로 2 ~ 5절과 8절의 표 행을 다시 찾았다. FR은 277, 277, 없음으로 같고, NFR 행은 39, 39, 없음(NFR-44까지)에서 지금 값으로 바꿨다. NFR-45는 8절 41 행에 있다. 삭제되거나 옮긴 ID가 표 행에 남은 것은 0개다)

삭제되거나 옮긴 요구사항은 SRS에 ID가 남고 요구사항 칸이 "(삭제"로 시작한다. 대조 스크립트는 그런 행을 "빠진 것"으로 세지 않고, 거꾸로 그 ID가 테스트 행이나 리허설 행에 남아 있으면 오류로 센다. 2026-11-30에 그런 행은 0개다. 그래서 지우거나 옮긴 테스트는 표에서 빼고 표 아래 목록에 이름과 날짜를 남겼다(2.7, 3.7, 5.1, 8.1, 8.4). 삭제된 것은 FR-227(본문 안 광고), FR-238 ~ FR-241(노드 명령), NFR-36 ~ NFR-38(노드와 failover)이고, seren-infra로 옮긴 것은 FR-232 ~ FR-236(점검 화면), NFR-9(가정 공유기 포트), NFR-33(점검 응답 시간)이다. FR-227의 행들은 지웠고 FR-269가 본문 안에 광고가 없는 것을 본다. `check:trace`도 같은 규칙을 쓴다. (2026-11-30 변경. 이전 문단은 "삭제된 요구사항은 SRS에 ID가 남고 요구사항 칸이 '(삭제'로 시작한다. 대조 스크립트는 그런 행을 '빠진 것'으로 세지 않고, 거꾸로 삭제된 ID가 테스트 행이나 리허설 행에 남아 있으면 오류로 센다. 지금 삭제된 것은 FR-227(본문 안 광고) 하나다. 그 행들은 지웠고 FR-269가 본문 안에 광고가 없는 것을 본다. `check:trace`도 같은 규칙을 쓴다."였다)

구현이 시작되면 같은 대조를 테스트 코드까지 넓힌 `npm run check:trace`가 CI에서 돈다 (7절).

도메인 요구사항(DR-1 ~ DR-17)은 SRS에 검증 열이 없고 FR과 NFR이 그 규칙을 나눠 갖는다. 어느 행이 어느 DR을 보는지는 다음과 같다. `check:trace`는 이 표와 테스트 이름에서 DR을 찾는다.

| DR | 확인하는 행 | 자동으로 못 보는 것 |
| --- | --- | --- |
| DR-1 | FR-117, FR-118 (주소가 `/<locale>/`로 시작), FR-129 (`/`의 언어) | |
| DR-2 | FR-103, FR-122 (같은 slug의 번역 짝) | |
| DR-3 | FR-117 (글 주소 형식), FR-130 (옛 주소의 redirect) | |
| DR-4 | FR-127 (tag는 피드에만), FR-123 (사이트맵에 tag 화면 주소가 없다), FR-130 (옛 `/tags/...` 화면은 redirect) | |
| DR-5 | 2.1과 3.2의 DR-5 행 | |
| DR-6 | FR-128 (피드에서 뺀다), FR-173, FR-174 ("AI 생성" 표시) | |
| DR-7 | 4.1의 DR-7 행, FR-45 | |
| DR-8 | FR-81 (대소문자 병합), FR-80 (용어 주소), FR-78 (언어별 설명) | |
| DR-9 | 2.3의 FR-105, DR-9 행 (2026-11-30 변경. 이전에는 "2.7의 점검 화면 문구"도 있었다. 점검 화면 문구는 seren-infra가 갖는다) | 점검 화면 문구에 '노트북'이 없는지는 seren-infra STP가 본다 |
| DR-10 | FR-14, FR-15, FR-147, FR-201 (기기 시계 기준) | |
| DR-11 | FR-119, FR-120 (서버 HTML), FR-123 (사이트맵), 3.3의 DR-11 행 (noindex) | |
| DR-12 | NFR-13 (서버가 쿠키를 굽지 않는다), FR-259 (수락하기 전에는 광고 단위와 광고 script가 없다), FR-260 (수락하기 전에는 GA4가 없다), 4.2의 NFR-30 행 (광고 설정 값과 GA4 측정 ID가 있는 빌드에서 선택 전과 거부한 브라우저의 쿠키와 저장소 키), FR-268 (giscus 로그인 세션을 방침이 알린다), NFR-44 (3.9의 container stdout 행, 8절 42) (2026-11-30 변경. NFR-44를 더했다) | Gateway access log와 Hubble L7 flow가 실제로 꺼져 있는지는 8절 42가 cluster에서 본다. 끄는 일은 seren-infra 몫이다. (2026-11-30 변경. 이전에는 "서버가 로그에 방문자 데이터를 남기지 않는지는 SIP의 설치 확인이 본다"였다) 수락한 방문자에게 실제 광고와 GA4가 무엇을 남기는지는 8절 22와 25가 본다. giscus 로그인 세션(`giscus-session`)은 DR-12가 동의 없이 두는 예외다. 테스트는 giscus를 가짜로 두고 로그인하지 않으므로 그 키가 생기지 않는다. NFR-30 행의 "6.5의 키뿐"은 로그인하지 않은 브라우저에 대한 것이고, 실제 로그인 뒤의 키는 8절 14에서 본 대로 적는다 |
| DR-13 | NFR-22 (`check:assets`가 출처 목록을 대조한다) | 그림과 이름이 남의 것이 아닌지는 PR 리뷰에서 눈으로 본다 |
| DR-14 | FR-228 ("광고" 표시), FR-190 (자동 광고 끔), FR-269 (글 끝 한 자리 말고는 광고가 없다) | 광고가 창이나 메뉴 모양으로 보이지 않는지는 8절 22에서 눈으로 본다 |
| DR-15 | 2.1과 3.2의 FR-206 행 | |
| DR-16 | 8절 39 (같은 image tag의 Pod 둘에 같은 요청을 보내 응답을 대조), 3.9의 FR-272 행 (콘텐츠 폴더 mount 없이 뜬다) (2026-11-30 변경. 이전에는 "FR-238, NFR-37 (모든 노드가 같은 release)"였다. 둘 다 삭제됐다) | Pod가 방문자 데이터를 갖지 않는 것은 설계(SDD 4.9.1의 image 하나, SDD 4.9.8의 `readOnlyRootFilesystem`)로 지킨다. 테스트는 응답이 같은지만 본다 (2026-11-30 변경. 이전에는 "노드가 상태를 갖지 않는 것은 설계(SDD 4.9.6)로 지키고 8절 28이 본다") |
| DR-17 | 2.6과 3.8의 DR-17 행 (`check:collected`. 광고 설정 값과 GA4 측정 ID를 준 CSP에서도 돌아 AdSense와 GA4의 줄이 목록에 있는지 본다), FR-251 (방침의 표가 목록에서 나온다) | CSP에 출처가 드러나지 않는 수집(같은 출처의 저장소를 쓰는 코드, 업체가 서버에서 받는 것)은 검사가 못 본다. 도구를 더하는 PR의 리뷰가 본다. 목록의 내용이 업체 약관과 맞는지도 사람이 확인한다 (SRS 7.2) |
