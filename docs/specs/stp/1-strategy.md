## 1. 테스트 전략

구현은 TDD로 한다. 변경마다 실패하는 테스트를 먼저 쓰고, 그다음 코드를 쓰고, 마지막에 정리한다. 커밋도 같은 순서다: `test:` → `feat:` → `refactor:`. 테스트 없는 구현 커밋은 없다 (SPMP 3).

테스트 이름은 확인하는 요구사항 ID로 시작한다 (NFR-23). 예: `FR-171 collectErrors reports both file paths for a duplicate slug`. 한 테스트가 여러 요구사항을 보면 ID를 쉼표로 잇는다. 이름은 영어로 쓴다. 코드, 커밋, PR 본문이 영어이기 때문이다. PR 본문은 그 PR이 다룬 ID를 적는다.

SDD는 테스트할 수 있는 자리를 정해 두었다. 순수 함수(reducer, 거르기와 정렬, 검색, 장면 계산, 생성 함수, Worker의 `handle`)는 단위 테스트가, 시각에 걸린 것은 가짜 시계가, 콘텐츠에 걸린 것은 fixture가 맡는다. 이 문서는 그 자리에 도구와 계층을 붙인다. 도구를 고른 이유는 SDD 12.1 "테스트 도구"에 있다.

### 1.1 계층

DB가 없다. "DB" 열은 그 계층이 읽는 콘텐츠와 빌드 결과로 읽는다.

| 계층 | 도구 | 대상 | DB | 속도 |
| --- | --- | --- | --- | --- |
| 단위 | Vitest (Node 환경) | 순수 함수와 모듈 함수: `src/content/`, `src/windows/reducer.ts`와 `url.ts`, `src/shell/`의 함수, `src/scene/`, `src/features/`의 함수, `src/seo/`, `src/redirects/`, `src/proxy.ts`, `next.config.ts`의 헤더 함수, `workers/maintenance/`의 함수 | fixture 콘텐츠나 테스트 안에서 만든 값 | 아직 안 쟀다 |
| 통합 (빌드 파이프라인) | Vitest (Node 환경) + `npm run build` + `next start` | 콘텐츠 검사, 생성 단계, `next build`의 결과물: HTML, 피드, 사이트맵, 데이터 파일, redirect, 응답 헤더 | fixture 콘텐츠로 한 빌드 한 벌 | 아직 안 쟀다 |
| 통합 (배포 명령) | Vitest (Node 환경) + 가짜 명령 | `deploy/deploy.sh`의 순서와 실패 처리 | 임시 배포 루트 | 아직 안 쟀다 |
| 화면 (컴포넌트) | Vitest (jsdom 환경) + React Testing Library | 컴포넌트 하나나 창 하나의 조작과 표시. 배치와 픽셀이 필요 없는 것 | 테스트 안에서 만든 값, 가짜 `fetch` | 아직 안 쟀다 |
| 화면 (브라우저) | Playwright | 배치, CSS, Canvas 픽셀, 클립보드, 요청 건수, 브라우저 저장소처럼 실제 브라우저가 필요한 것 | fixture 빌드를 띄운 `next start` | 아직 안 쟀다 |
| 종단 | Playwright (chromium, firefox, webkit) + axe | 사용사례 UC-1 ~ UC-14의 흐름, 접근성, 폭, JavaScript 끔 | fixture 빌드를 띄운 `next start` | 아직 안 쟀다 |
| 정적 검사 | ESLint, `tsc --noEmit`, gitleaks, 레포의 검사 스크립트 | lint, 타입, 시크릿과 내부 주소, 테스트 이름, 문자열 사전, 자산 목록 | 레포 파일 | 아직 안 쟀다 |
| 성능 측정 | Lighthouse CLI | 글 주소 3개의 모바일 Performance 점수 (NFR-1) | fixture 빌드, 리허설에서는 실제 주소 | 아직 안 쟀다 |
| 손으로 하는 확인 | 리허설 도구(`tools/rehearsal/`), `curl`, 대시보드 | 실제 서버, Cloudflare, 실제 콘텐츠가 있어야 하는 것 (8절) | 실제 콘텐츠 폴더 | 해당 없음 |

도구 한 줄 설명.

- Vitest: 테스트 실행기다. 테스트 파일을 찾아 돌리고 가짜 타이머와 가짜 함수를 준다.
- React Testing Library: 컴포넌트를 가짜 DOM에 그리고 버튼 이름이나 글자로 요소를 찾아 누르는 도구다. jsdom은 Node.js 안에서 도는 가짜 DOM이다.
- Playwright: 실제 브라우저 엔진 세 개를 코드로 모는 도구다. 요청을 가로채고, 시계를 멈추고, 화면 폭과 시간대를 바꿀 수 있다.
- axe: 접근성 규칙(이름과 역할, 명암비 등)을 화면에 돌려 위반 목록을 내는 검사기다. `@axe-core/playwright`로 Playwright 안에서 돈다.
- Lighthouse CLI: 페이지를 열어 성능 점수를 재는 Google의 도구다.
- gitleaks: 커밋 내용에서 토큰과 키 모양의 문자열을 찾는 도구다.

테스트 폴더는 계층마다 하나다.

```
tests/
  unit/          # 단위. *.test.ts
  build/         # 통합(빌드 파이프라인). *.test.ts
  deploy/        # 통합(배포 명령). *.test.ts. Linux에서만 돈다
  components/    # 화면(컴포넌트). *.test.tsx
  screen/        # 화면(브라우저). *.spec.ts
  e2e/           # 종단. *.spec.ts
  fixtures/content/   # 테스트용 콘텐츠 폴더 (NFR-25)
  fixtures/legacy/    # 옛 블로그에서 옮긴 대조용 파일: ads.txt 사본, redirect 표본 주소 표
tools/
  trace/         # 테스트 이름 검사, 요구사항 대조 스크립트
  rehearsal/     # 8절의 리허설 도구
```

### 1.2 원칙

- 테스트에서 외부 호출 없음. 가짜로 두는 것은 다음과 같다.

| 외부 서비스 | 가짜로 두는 방법 | 요구사항 |
| --- | --- | --- |
| giscus (`giscus.app`) | Playwright가 그 출처의 요청을 가로채 빈 문서를 준다. 테스트는 요청의 query(repo, 찾는 낱말, 테마)를 본다 | FR-72, FR-73, FR-111 |
| Compiler Explorer (`godbolt.org`) | 단위와 컴포넌트는 가짜 `fetch`, 브라우저 테스트는 요청 가로채기로 정해 둔 응답을 준다 | FR-98, NFR-12 |
| Cloudflare Web Analytics (`static.cloudflareinsights.com`, `cloudflareinsights.com`) | 빌드에 가짜 token을 준다. beacon script 요청을 가로채, 문서를 열 때와 `history.pushState`가 불릴 때 보고 요청을 한 건씩 보내는 대역 script를 준다. 테스트는 보고 요청 건수를 센다 | FR-175, NFR-30 |
| AdSense (`pagead2.googlesyndication.com`) | 가짜 게시자 ID와 광고 단위 ID를 준 빌드에서 그 출처의 요청을 가로채 빈 script를 준다 | FR-149, FR-230, FR-231 |
| Cloudflare API (cache 비우기) | 배포 명령 테스트에서 `curl`을 가짜 명령으로 바꿔 부른 인자만 기록한다 | FR-141 |
| 점검 화면 Worker가 부르는 원래 경로 | `handle(request, fetchOrigin)`의 `fetchOrigin`에 가짜 응답을 넣는다 | FR-232, FR-237 |

- 가짜로 본 것은 가짜가 흉내 낸 만큼만 확인된 것이다. 실제 서비스에서의 동작은 8절 리허설이 본다. 어느 요구사항이 리허설까지 가야 닫히는지는 9절에 표시한다.
- 테스트 DB와 운영 DB를 맞추는 방법: DB가 없다. 대신 콘텐츠를 맞춘다. `tests/fixtures/content/`는 서버 콘텐츠 폴더와 같은 구조이고 (SDD 2.2), 테스트와 CI는 `CONTENT_DIR=tests/fixtures/content`를 명시해서만 돈다 (NFR-25). 기본값은 없다. 실제 콘텐츠(글 209편)로만 드러나는 것은 리허설에서 본다.
- 깨진 콘텐츠(필수 값 없음, slug 중복, 없는 용어 slug, 틀린 공지 종류)는 fixture 폴더에 두지 않는다. 테스트가 fixture 폴더를 임시 폴더로 복사한 뒤 깨진 파일 하나를 더해 쓴다. fixture 폴더 자체는 언제나 빌드에 성공한다.
- 개수가 많이 필요한 검증(글 120개, 검색 결과 60건)은 컴포넌트 테스트가 테스트 안에서 값을 만들어 쓴다. fixture 폴더에 글 120편을 두지 않는다.
- 시간은 가짜 타이머. 단위와 컴포넌트는 Vitest의 가짜 타이머(`vi.useFakeTimers`, `vi.setSystemTime`), 브라우저는 Playwright의 clock을 쓴다. 대상은 트레이의 날짜와 시각(FR-14, FR-15), NEW! 표시(FR-147), 바탕 장면의 빛 효과(FR-180 ~ FR-183), 안 읽은 공지의 30일(FR-201), 부팅 화면의 1.5초(FR-209)다. 시간대는 Playwright의 `timezoneId`로 바꾼다 (FR-196).
- 시크릿은 가짜 값만. CI에는 시크릿이 없다 (SDD 10). 테스트 빌드가 받는 값은 가짜 beacon token과 가짜 광고 설정 값뿐이고 둘 다 공개 값의 자리다.
- 광고 테스트는 빌드 두 벌로 돈다 (SDD 10). 기본 빌드는 광고 설정 값이 없고, 광고 빌드는 가짜 광고 설정 값을 준다. 기본 빌드가 지금 운영 상태(사이트 승인 전)와 같다.
- 클립보드는 세 엔진의 권한 모델이 달라, 페이지가 뜨기 전에 `navigator.clipboard.writeText`를 기록 함수로 바꿔 넣고 부른 값을 본다 (FR-63, FR-93, FR-218).
- 코드 coverage 수치는 목표로 두지 않는다. 추적 기준은 요구사항 ID다. 테스트 행이 없는 요구사항과 요구사항 ID가 없는 테스트가 gap이고, 스크립트가 둘 다 센다 (1.5).
- 측정값이 목표인 요구사항(NFR-1, NFR-2, NFR-3, NFR-5, NFR-33, NFR-34)의 수치는 구현 전에 잡은 값이다 (SRS 7.2). 잰 값은 9절에 적는다.

### 1.3 명령

`CONTENT_DIR`은 npm script가 `tests/fixtures/content`로 준다 (SDD 10). 이름은 구현 첫 PR에서 `package.json`에 넣는다.

| 명령 | 내용 |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:unit` | 단위 테스트 (`tests/unit/`) |
| `npm run test:components` | 화면(컴포넌트) 테스트 (`tests/components/`) |
| `npm test` | 위 둘을 같이 돈다 |
| `npm run check:content` | 콘텐츠 검사 (SDD 4.7.6). 테스트가 임시 폴더를 가리켜 부르기도 한다 |
| `npm run build` | 콘텐츠 검사 → 이미지 연결 → 생성 → `next build` (SDD 4.7.1) |
| `npm run test:build` | 통합(빌드 파이프라인) 테스트. 빌드를 한 번 하고 `next start`를 띄운 뒤 돈다 |
| `npm run test:deploy` | 통합(배포 명령) 테스트. Linux에서만 돈다 |
| `npm run test:screen` | 화면(브라우저) 테스트. 기본은 chromium |
| `npm run test:e2e` | 종단 테스트. 기본은 chromium, `-- --project=all`이면 세 엔진 |
| `npm run test:ads` | 가짜 광고 설정 값을 준 빌드에서 광고 테스트만 돈다 |
| `npm run test:lighthouse` | Lighthouse CLI로 fixture 글 주소 3개를 재고 중앙값을 찍는다 (NFR-1) |
| `npm run check:test-names` | 요구사항 ID로 시작하지 않는 테스트 이름을 찾는다 (NFR-23) |
| `npm run check:trace` | SRS의 FR과 NFR마다 테스트나 이 문서의 리허설 행이 있는지 대조한다 |
| `npm run check:strings` | 사전 파일 밖 컴포넌트 소스의 한글 문자열 리터럴을 찾는다 (NFR-32) |
| `npm run check:assets` | `docs/assets.md`와 `public/`의 그림, 글꼴, 커서 파일을 대조한다 (NFR-22) |
| `npm run check:repo` | 사설 IP 대역과 tailnet 주소 패턴을 찾는다 (NFR-11). 시크릿 검사는 gitleaks가 맡는다 |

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
| h2가 3개인 글과 2개인 글 | FR-227 |
| 제목이 긴 글 | FR-56, FR-156, FR-224 |
| 글이 1편인 카테고리와 11편인 카테고리(EN), 글이 0편인 카테고리(트리에만 있음), 트리에 없는 폴더 | FR-188, FR-118, FR-140 |
| 용어사전 jsonl: `Tailscale`, `kubernetes`, 대소문자만 다른 `API`와 `api` 두 줄 | FR-79, FR-81, FR-86, FR-91 |
| 공지 3개 이상(점검과 업데이트, 점검 하나는 시작 `2026-12-01T02:00+09:00`과 끝 `2026-12-01T04:00+09:00`, 다른 하나는 시작 `2026-12-01T23:00+09:00`과 끝 `2026-12-02T01:00+09:00`). 공지가 0개인 경우는 컴포넌트 테스트가 빈 목록으로 본다 | FR-142, FR-196, FR-202, FR-204 |
| 옛 redirect 규칙 몇 개의 목적지가 되는 글 | FR-130 |

### 1.5 요구사항 대조

2026-11-29에 SRS의 FR-1 ~ FR-248과 NFR-1 ~ NFR-37을 이 문서의 테스트 표와 리허설 표(2 ~ 5절, 8절의 표 행)에서 스크립트로 찾았다. ID가 행에 글자 그대로 나오는지만 본 것이고, 범위 표기(`FR-1 ~ FR-20`) 안에 든 것은 세지 않았다. 2 ~ 4절의 테스트 행은 358개이고 이름이 요구사항 ID로 시작하지 않는 행은 0개다.

| 종류 | SRS에 있는 수 | 표 행에 나오는 수 | 빠진 것 |
| --- | --- | --- | --- |
| FR | 248 | 248 | 없음 |
| NFR | 37 | 37 | 없음 |

구현이 시작되면 같은 대조를 테스트 코드까지 넓힌 `npm run check:trace`가 CI에서 돈다 (7절).
