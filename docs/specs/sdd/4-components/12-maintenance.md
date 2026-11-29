### 4.12 점검 판정 설정 (FR-237, FR-248, FR-285, FR-286)

2026-11-29 추가. (2026-11-30 변경. 이전 제목은 "점검 화면 (FR-232 ~ FR-237, FR-248, NFR-33)"이었고, 블로그 레포의 Cloudflare Worker(`workers/maintenance/`)가 요청을 넘기고 점검 화면 HTML(`page.ts`)을 그렸으며 추가 노드의 대비 hostname 경로가 있었다. 점검 화면의 Worker, 문구, 언어 선택, 응답 헤더, 렌더링, 응답 시간은 seren-infra 공용 점검 Worker가 갖는다(SRS 7.1, FR-232 ~ FR-236과 NFR-33을 seren-infra로 옮김. 개발자 결정). 대비 hostname 경로(`fallbackRequest`, `restoreLocation`, WAF 규칙, `FALLBACK_*`)는 장애 대비 노드와 함께 없어졌다. 이전 내용은 커밋 `301a0e7`의 이 파일에 있다)

| 항목 | 내용 |
| --- | --- |
| 책임 | seren-infra 공용 점검 Worker가 블로그 요청을 판정할 때 쓰는 블로그 쪽 설정 둘을 그 Worker의 설정 형식으로 낸다: locale prefix 목록과 페이지 경로 규칙. 블로그 Pod가 응답하는 동안 점검 화면이 끼어들지 않는 것(FR-237)과 다시 응답하면 원래 응답이 나가는 것(FR-248)은 블로그 주소에서 재는 동작이고, 지키는 것은 그 Worker다 |
| 제공 인터페이스 | `npm run build:maintenance`가 만드는 `dist/maintenance/config.json`. 순수 함수 `isPageRequest`(규칙 검증용). FR-237, FR-248, FR-285, FR-286. 사용사례: UC-12 |
| 의존 | seren-infra 점검 Worker(요청 처리, "origin에 닿지 못함" 판정, 점검 화면, route) |
| 구현 모듈 | `src/maintenance/rules.ts`, `scripts/build-maintenance.ts` |

3.3 스파이크에서 같은 판정 규칙으로 짠 Worker가 origin이 떠 있을 때 응답을 바꾸지 않는 것을 확인했다. seren-infra 공용 Worker는 그 규칙을 옮겼다(seren-infra SDD 4.4).

#### 4.12.1 구성

```
방문자 ──> Cloudflare edge ──> Single Redirect(/ 의 언어) ──> 점검 Worker(seren-infra) ──> edge cache ──> Tunnel ──> cluster ──> 블로그 Pod
                                                                │ 블로그 설정: locale prefix, 페이지 경로 규칙
                                                                └─ origin에 닿지 못한 응답이면 seren-infra의 점검 응답(503)
```

- 블로그가 내는 것 (Claude Opus 5.5 결정, 개발자 위임): `src/maintenance/rules.ts`의 `rules` 하나를 `scripts/build-maintenance.ts`가 `dist/maintenance/config.json`으로 쓴다. 키 이름과 형식은 seren-infra 점검 Worker의 프로젝트 설정을 따른다. 값은 아래 두 가지다.
  - locale prefix 목록 (FR-285): `/kr/`, `/en/`. DR-1의 언어 둘과 같다. Worker가 점검 화면의 언어를 고르는 데 쓴다. 기본 언어는 `kr`이다.
  - 페이지 경로 규칙 (FR-286): 4.12.2.
- 넘기는 방법: 규칙을 바꾸면 운영자가 `config.json`을 seren-infra 레포 `workers/maintenance/projects/kibotos-blog/`에 PR로 넣는다. 그 레포의 CI가 Worker를 다시 배포한다. 블로그 image 빌드와는 별개다. (2026-11-30 변경. 이전에는 운영자가 개발 기기에서 `npm run deploy:worker`(`wrangler deploy`)를 돌렸다)
- 점검 화면의 문구, 모양, CSP, 응답 헤더(`Retry-After`, `Cache-Control: no-store`), route, 하루 한도 처리(Fail open), `passThroughOnException`, Worker 배포 token은 seren-infra가 맡는다. (2026-11-30 변경. 이전에는 이 절과 7.18이 정했다)

#### 4.12.2 페이지 경로 규칙 (FR-286)

- 마지막 조각에 점이 없고, 경로가 `/_next/`, `/data/`, `/og/`, `/static/`으로 시작하지 않으며, 요청에 `RSC` 헤더(창을 열 때 받는 RSC payload 요청)가 없으면 페이지 요청이다. 피드와 사이트맵(`/feed.xml`, `/sitemap.xml`, `/tags/<tag>/feed.xml`)은 마지막 조각에 점이 있어 페이지가 아니다. `Accept` 헤더는 보지 않는다. `curl`의 기본 `Accept`는 `*/*`라서 헤더로 판정하면 검증이 틀린다.
- Worker 설정에 들어가는 값: 페이지가 아닌 경로 prefix `/_next/`, `/data/`, `/og/`, `/static/`, 페이지가 아니게 만드는 헤더 `RSC`. "마지막 조각에 점"은 Worker의 공통 규칙이다.
- `isPageRequest(rules, request)`는 블로그 레포에서 규칙을 FR-286의 표본 주소로 검증하는 함수다. 실제 판정은 seren-infra Worker가 같은 규칙으로 한다.
- (2026-11-30 변경. 이전에는 이 소절이 "요청 처리 (FR-232, FR-234, FR-236, FR-237)"였고 처리 순서, `isOriginDown`의 상태 코드 목록(502, 504, 520 ~ 527, 530), 503과 `Retry-After: 600`을 정했다. 그 판정과 값은 seren-infra 몫이다. Gateway가 backend 없을 때 내는 코드도 seren-infra가 cluster 구축 뒤 재서 정한다)

#### 4.12.3 점검 화면

(삭제, 2026-11-30, seren-infra로 이동) 이전에는 `maintenanceLocale`, `renderMaintenancePage`와 화면 내용(모래시계 그림, 문구, 외부 파일 없는 HTML, `data:` favicon)을 적었다. 화면 설계는 seren-infra가 갖는다. 7.18도 같다.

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
    W-->>V: 503 점검 화면 (언어는 블로그 locale prefix로, 페이지 여부는 블로그 경로 규칙으로)
  end
```
