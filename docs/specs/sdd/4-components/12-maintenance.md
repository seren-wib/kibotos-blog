### 4.12 점검 화면 (FR-232 ~ FR-237, FR-248, FR-285, FR-286, NFR-33)

2026-11-29 추가. (2026-11-30 변경. 이전에는 블로그 레포의 Cloudflare Worker(`workers/maintenance/`)가 이 절이었고 추가 노드의 대비 hostname 경로가 있었다. Worker는 seren-infra의 공용 점검 Worker 하나가 되었고, 블로그는 그 Worker가 받는 설정(점검 HTML 두 벌, 화면 경로 규칙, 주소 → 언어 규칙)을 낸다. 대비 hostname 경로(`fallbackRequest`, `restoreLocation`, WAF 규칙, `FALLBACK_*`)는 장애 대비 노드와 함께 없어졌다. 이전 내용은 커밋 `301a0e7`의 이 파일에 있다) (Claude Opus 5.5 결정, 개발자 위임)

| 항목 | 내용 |
| --- | --- |
| 책임 | 블로그 Pod가 응답하지 못하고 edge cache에도 없는 주소에 나갈 503 점검 화면의 HTML(한국어, 영어)과, 화면 요청과 화면이 아닌 요청을 가르는 경로 규칙을 seren-infra 공용 점검 Worker의 설정 형식으로 낸다. origin이 응답하는 동안 응답을 바꾸지 않는 것(FR-237)은 그 Worker가 지키고, 블로그는 검증 표본을 준다 |
| 제공 인터페이스 | `npm run build:maintenance`가 만드는 `dist/maintenance/`(`kr.html`, `en.html`, `config.json`). 순수 함수 `maintenanceLocale`, `renderMaintenancePage`, `isPageRequest`(규칙 검증용). FR-232 ~ FR-237, FR-248, FR-285, FR-286, NFR-33. 사용사례: UC-12 |
| 의존 | 셸(화면 문자열 사전). seren-infra 점검 Worker(요청 처리, `isOriginDown`, 응답 헤더, route) |
| 구현 모듈 | `src/maintenance/page.ts`, `src/maintenance/rules.ts`, `scripts/build-maintenance.ts` |

3.3 스파이크에서 이 설계대로 짠 Worker가 origin이 떠 있을 때 응답을 바꾸지 않고, origin이 꺼졌을 때 cache에 없는 주소에 1.03초 안에 503을 주는 것을 확인했다. seren-infra 공용 Worker는 그 처리 규칙을 그대로 옮겼다(seren-infra SDD 4.4).

#### 4.12.1 구성

origin이 응답하지 못하면 요청은 cluster에 닿지 못하므로 점검 화면은 cluster 밖에서 나가야 한다. seren-infra 공용 점검 Worker가 블로그 hostname의 요청을 받아 원래 경로(edge cache, 없으면 Tunnel과 cluster)로 넘기고, 돌아온 응답이 "origin에 닿지 못했다"는 뜻일 때만 블로그의 점검 응답으로 바꾼다.

```
방문자 ──> Cloudflare edge ──> Single Redirect(/ 의 언어) ──> 점검 Worker(seren-infra) ──> edge cache ──> Tunnel ──> cluster ──> 블로그 Pod
                                                                │
                                                                └─ origin에 닿지 못한 응답이면 블로그가 준 503 점검 HTML
```

- 블로그가 내는 것: `scripts/build-maintenance.ts`가 `renderMaintenancePage('kr')`, `renderMaintenancePage('en')`의 결과와 `src/maintenance/rules.ts`의 규칙을 `dist/maintenance/`에 쓴다. 형식은 seren-infra 점검 Worker의 프로젝트 설정(`nonPagePrefixes`, `nonPageHeaders`, `locales`, `pickLocale`, `defaultLocale`)이다 (FR-285, FR-286).
- 넘기는 방법: 문구나 규칙을 바꾸면 운영자가 `npm run build:maintenance`의 결과를 seren-infra 레포 `workers/maintenance/projects/kibotos-blog/`에 PR로 넣는다. 그 레포의 CI가 Worker를 다시 배포한다. 블로그 image 빌드와는 별개다. 점검 화면은 문구나 모양을 바꿀 때만 다시 낸다. (2026-11-30 변경. 이전에는 운영자가 개발 기기에서 `npm run deploy:worker`(`wrangler deploy`)를 돌렸다)
- 점검 화면의 문구는 `src/i18n/kr.ts`, `en.ts`의 `maintenance` 항목을 import해 HTML에 넣는다. 문자열 사전이 한 곳이다 (NFR-32).
- Worker의 route, 하루 한도 처리(Fail open), `passThroughOnException`, Worker 배포 token은 seren-infra가 맡는다. (2026-11-30 변경. 이전에는 이 절이 정했다)

#### 4.12.2 요청 처리 (FR-232, FR-234, FR-236, FR-237)

- 요청 처리 순서와 "origin에 닿지 못함"을 가르는 상태 코드 목록은 seren-infra 점검 Worker가 정한다. 블로그가 요구하는 동작은 SRS FR-232, FR-237이다: 블로그 Pod가 응답하지 못하면 점검 화면, 블로그 Pod가 응답하면(500, 503을 직접 냈어도) 그 응답 그대로. (2026-11-30 변경. 이전에는 `isOriginDown`이 참인 코드를 502, 504, 520 ~ 527, 530으로 이 절이 정했고, 502를 "nginx는 있고 Next.js가 없을 때"로 적었다. nginx가 없어졌고 Gateway가 backend 없을 때 내는 코드는 seren-infra가 cluster 구축 뒤 재서 정한다)
- 화면 경로 규칙 (FR-236, FR-286): 마지막 조각에 점이 없고, 경로가 `/_next/`, `/data/`, `/og/`, `/static/`으로 시작하지 않으며, 요청에 `RSC` 헤더(창을 열 때 받는 RSC payload 요청)가 없으면 화면 요청이다. 화면 요청이면 점검 HTML을, 아니면 본문이 빈 응답을 준다. `Accept` 헤더는 보지 않는다. `curl`의 기본 `Accept`는 `*/*`라서 헤더로 판정하면 FR-232의 검증이 빈 본문을 받는다. 피드와 사이트맵(`/feed.xml`, `/sitemap.xml`)은 마지막 조각에 점이 있어 화면이 아니다.
- `isPageRequest(rules, request)`는 블로그 레포에서 규칙 파일을 FR-286의 표본 주소로 검증하는 함수다. 실제 판정은 seren-infra Worker의 같은 이름 함수가 같은 규칙으로 한다.
- 응답 헤더: 상태 503, `Retry-After`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`는 Worker가 붙인다 (FR-234). `Retry-After` 값은 seren-infra가 정한다. (2026-11-30 변경. 이전에는 이 절이 600초로 정했다)
- origin이 다시 응답하면 Worker가 정상 응답을 그대로 넘기므로 같은 주소가 원래 화면을 준다. 점검 응답은 `no-store`라 edge와 브라우저에 남지 않는다 (FR-248).
- cache에 있는 주소는 edge cache가 200을 주므로 origin이 응답하지 못해도 그대로 나간다 (NFR-5). 점검 응답은 origin을 기다리지 않는다. NFR-33의 5초는 3.3에서 재고 통과했다.

#### 4.12.3 점검 화면 (FR-232, FR-233, FR-235)

- 경로: `renderMaintenancePage`의 HTML.
- 입력: 언어.
- 처리: `maintenanceLocale(pathname)`이 `/en`이거나 `/en/`으로 시작하면 `en`, 그 밖은 `kr`을 돌려준다 (FR-233). 같은 규칙을 Worker 설정의 `pickLocale: [{ prefix: "/en", locale: "en" }]`, `defaultLocale: "kr"`로 낸다. `renderMaintenancePage(locale)`이 문자열 하나로 된 HTML을 만든다.
- 응답: 단색 바탕 위 작은 대화상자 하나다. 모래시계 그림(inline SVG), "서버 점검 중이에요", "잠시 뒤 다시 와 주세요", "다시 시도" 링크(같은 주소). CSS는 `<style>` 안에 있고 글꼴은 기기의 고정폭 글꼴이다. script, 외부 CSS, 글꼴 파일, 그림 파일을 부르지 않는다 (FR-235). `<head>`에 `<link rel="icon" href="data:,">`를 넣어 브라우저가 `/favicon.ico`를 따로 요청하지 않게 한다. origin이 응답하지 못하는 동안에는 그 파일들도 cache에 없으면 못 받기 때문이다. `<head>`에 `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">`를 넣는다. Worker가 HTML을 바꾸지 않으므로 CSP가 Worker의 헤더에 기대지 않는다 (2026-11-30 변경. 이전에는 Worker가 이 CSP를 헤더로 붙였다).
- 오류: 해당 없음.
- 방문자에게 보이는 글자에는 '서버'라고 쓴다 (DR-9).
- 점검 화면에 공지 내용을 싣지 않는다. Worker는 콘텐츠 폴더를 볼 수 없고, 공지 데이터 파일이 cache에 남아 있다는 보장이 없다.

#### 4.12.4 시퀀스

블로그 Pod가 응답하지 못할 때 방문 (UC-12). (2026-11-30 변경. 이전에는 대비 hostname 분기가 있었다)

```mermaid
sequenceDiagram
  participant V as 방문자
  participant W as 점검 Worker (seren-infra)
  participant C as edge cache
  participant T as Tunnel, cluster
  V->>W: GET /kr/blog/dev/git/x/
  W->>C: fetch(request)
  alt cache에 있음
    C-->>W: 200
    W-->>V: 200 (그대로)
  else cache에 없음
    C->>T: origin으로
    T-->>C: origin에 닿지 못함 (Tunnel 끊김, 블로그 Pod 없음)
    C-->>W: 그 응답
    W-->>V: 503 블로그 점검 화면, Retry-After
  end
```
