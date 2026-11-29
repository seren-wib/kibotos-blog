### 4.12 점검 화면 (FR-232 ~ FR-237, FR-248, NFR-33)

2026-11-29 추가.

| 항목 | 내용 |
| --- | --- |
| 책임 | 서버가 응답하지 못하고 edge cache에도 없는 주소에 503 점검 화면을 낸다. 서버가 응답하는 동안에는 아무것도 바꾸지 않는다. 추가 노드가 붙어 있으면 점검 화면을 내기 전에 그 노드의 대비 hostname으로 한 번 더 받는다 (2026-11-29 변경. 대비 경로를 더했다. 4.9.6) |
| 제공 인터페이스 | Cloudflare Worker 하나(route `kibotos.dev/*`). 순수 함수 `handle`, `isOriginDown`, `isPageRequest`, `maintenanceResponse`, `fallbackRequest`, `restoreLocation`. FR-232 ~ FR-237, FR-248, NFR-33, NFR-38. 사용사례: UC-12 (2026-11-29 변경. 대비 경로의 함수 둘과 NFR-38을 더했다) |
| 의존 | 배포와 edge(Cloudflare 설정, 노드), 셸(화면 문자열 사전) |
| 구현 모듈 | `workers/maintenance/src/index.ts`, `handle.ts`, `page.ts`, `workers/maintenance/wrangler.toml` |

3.3 스파이크에서 이 설계대로 짠 Worker가 서버가 떠 있을 때 응답을 바꾸지 않고, 서버가 꺼졌을 때 cache에 없는 주소에 1.03초 안에 503을 주는 것을 확인했다. 고친 것은 없다. (2026-11-29 변경. 이전에는 "스파이크로 확인하기 전이다"라고 적었다)

#### 4.12.1 구성

서버가 꺼지면 요청은 서버에 닿지 못하므로 점검 화면은 서버 밖에서 나가야 한다. Cloudflare Worker가 `kibotos.dev/*` 요청을 받아 원래 경로(edge cache, 없으면 Tunnel과 서버)로 넘기고, 돌아온 응답이 "서버에 닿지 못했다"는 뜻일 때만 점검 응답으로 바꾼다.

```
방문자 ──> Cloudflare edge ──> Single Redirect(/ 의 언어) ──> Worker ──> edge cache ──> Tunnel ──> 서버
                                                                │
                                                                └─ 서버에 닿지 못한 응답이면 503 점검 응답
```

- Worker의 코드는 얇은 껍데기(`index.ts`)와 순수 함수(`handle.ts`, `page.ts`)로 나눈다. `handle(request, fetchOrigin)`은 받아 올 함수를 인자로 받으므로 단위 테스트가 가짜 응답을 넣어 돌린다. (2026-11-29 변경) 셋째 인자 `fallback`(`{ origins, key }`)을 더해 `handle(request, fetchOrigin, fallback)`이다. `index.ts`가 Worker secret에서 만들어 넘긴다.
- 점검 화면의 문구는 `src/i18n/kr.ts`, `en.ts`의 `maintenance` 항목을 import해 Worker 빌드에 같이 묶는다. 문자열 사전이 한 곳이다 (NFR-32).
- Worker 배포는 서버의 `deploy` 명령과 별개다. 운영자가 개발 기기에서 `npm run deploy:worker`(`wrangler deploy`)를 돌린다. 점검 화면은 문구나 모양을 바꿀 때만 다시 배포한다.
- (2026-11-29 추가) `wrangler.toml`에는 route를 적지 않는다. route(시험용 hostname의 것, `kibotos.dev/*`)는 대시보드나 CLI로 붙이고 뗀다. 그래야 Worker를 다시 올려도 route가 바뀌지 않고, 시험용 hostname이 public 레포에 나오지 않는다. 대비 hostname 목록 `FALLBACK_ORIGINS`와 비밀 헤더 값 `FALLBACK_KEY`는 `wrangler secret put`으로 넣는다 (10). 되돌리기는 `wrangler rollback`으로 직전 버전을 올린다.
- Worker가 실패해도 사이트가 내려가지 않게 두 가지를 둔다. `index.ts`는 맨 먼저 `ctx.passThroughOnException()`을 부른다. Worker의 코드가 던지면 요청이 원래 경로로 간다. 이것이 없으면 Worker의 버그 하나가 모든 요청을 Cloudflare 오류 화면(1101)으로 만든다. route의 실패 처리는 "Fail open"으로 둔다. 이것은 무료 플랜의 하루 한도를 넘었을 때만 적용되고, 그날은 요청이 Worker를 건너뛰어 점검 화면이 안 나오지만 사이트는 평소대로 나간다.
- route는 `kibotos.dev/*` 전체다. 화면 주소만 고르는 route 패턴을 쓸 수 없기 때문이다. 글 주소에는 고정된 확장자가 없다.

#### 4.12.2 요청 처리 (FR-232, FR-234, FR-236, FR-237)

- 경로: `kibotos.dev`의 모든 요청.
- 입력: 요청, 원래 경로의 응답.
- 처리:

| 순서 | 조건 | 응답 |
| --- | --- | --- |
| 1 | 원래 경로의 응답을 받는다 (`fetch(request)`) | |
| 2 | `fetch`가 던지거나 `isOriginDown(status)`가 참이고, `FALLBACK_ORIGINS`에 대비 hostname이 있으며, 요청이 `GET`이나 `HEAD`다 (2026-11-29 추가. 그 밖의 method는 `fallbackRequest`가 `null`을 돌려 3으로 간다) | 대비 hostname마다 차례로 `fetch(fallbackRequest(request, origin, key))`. 처음으로 `isOriginDown`이 거짓인 응답을 `restoreLocation`을 거치고 `X-Kibotos-Origin: fallback` 헤더를 붙여 준다 (NFR-38). 기본 경로의 응답(4)에는 이 헤더를 붙이지 않는다. 리허설은 이 헤더로 어느 노드가 답했는지 가린다 |
| 3 | `fetch`가 던지거나 `isOriginDown(status)`가 참이다 (2026-11-29 변경. 2에서 받지 못한 경우를 포함한다) | `maintenanceResponse(request)` |
| 4 | 그 밖 | 받은 응답 그대로 (FR-237) |

- `isOriginDown(status)`가 참인 상태 코드: 502, 504, 520 ~ 527, 530. 530은 Tunnel이 끊겼을 때(오류 1033), 502는 nginx는 떠 있는데 Next.js 프로세스가 없을 때다. 서버가 직접 낸 500과 503은 바꾸지 않는다. 그것은 서버가 응답한 것이다.
- `maintenanceResponse(request)`: 화면 요청이면 `page.ts`의 HTML을, 아니면 본문이 빈 `text/plain`을 준다 (FR-236). `isPageRequest(request)`는 경로로만 판정한다. 마지막 조각에 점이 없고, 경로가 `/_next/`, `/data/`, `/og/`, `/static/`으로 시작하지 않으며, 요청에 `RSC` 헤더(창을 열 때 받는 RSC payload 요청)가 없으면 화면 요청이다. `Accept` 헤더는 보지 않는다. `curl`의 기본 `Accept`는 `*/*`라서 헤더로 판정하면 FR-232의 검증이 빈 본문을 받는다. 둘 다 상태 503, `Retry-After: 600`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`다 (FR-234).
- `fallbackRequest(request, origin, key)` (2026-11-29 추가): 경로, query, method, 헤더는 그대로 두고 host만 대비 hostname으로 바꾼 요청에 `X-Kibotos-Fallback: <key>` 헤더를 붙인다. WAF 규칙이 이 헤더 없이 대비 hostname으로 온 요청을 막는다 (4.9.6). method가 `GET`이나 `HEAD`가 아니면 대비 경로로 보내지 않는다. 이 사이트에 그런 요청은 없고, 다시 보내면 안 되는 요청을 두 번 보내지 않으려는 것이다.
- `restoreLocation(response, origin)` (2026-11-29 추가): `Location` 헤더의 host가 대비 hostname이면 `kibotos.dev`로 바꾼다. 나머지는 그대로다. 방문자가 대비 hostname으로 이동하지 않게 하려는 것이다.
- 응답: 2, 3, 4 중 하나. (2026-11-29 변경. 이전에는 2나 3)
- 오류: Worker의 코드가 던지면 `passThroughOnException` 때문에 원래 응답이 나간다.
- 서버가 다시 응답하면 1단계가 정상 응답을 받으므로 같은 주소가 원래 화면을 준다. 점검 응답은 `no-store`라 edge와 브라우저에 남지 않는다 (FR-248).
- cache에 있는 주소는 1단계에서 edge cache가 200을 주므로 서버가 꺼져 있어도 그대로 나간다 (NFR-5). Worker 안의 `fetch`가 zone의 Cache Rule을 그대로 타는지는 3.3에서 확인한다.
- 점검 응답은 서버를 기다리지 않는다. Tunnel이 끊겼으면 Cloudflare가 곧바로 530을 준다. NFR-33의 5초는 3.3에서 잰다.

#### 4.12.3 점검 화면 (FR-232, FR-233, FR-235)

- 경로: `maintenanceResponse`의 HTML.
- 입력: 요청 경로.
- 처리: `maintenanceLocale(pathname)`이 `/en`이거나 `/en/`으로 시작하면 `en`, 그 밖은 `kr`을 돌려준다 (FR-233). `renderMaintenancePage(locale)`이 문자열 하나로 된 HTML을 만든다.
- 응답: 단색 바탕 위 작은 대화상자 하나다. 모래시계 그림(inline SVG), "서버 점검 중이에요", "잠시 뒤 다시 와 주세요", "다시 시도" 링크(같은 주소). CSS는 `<style>` 안에 있고 글꼴은 기기의 고정폭 글꼴이다. script, 외부 CSS, 글꼴 파일, 그림 파일을 부르지 않는다 (FR-235). `<head>`에 `<link rel="icon" href="data:,">`를 넣어 브라우저가 `/favicon.ico`를 따로 요청하지 않게 한다. 서버가 꺼진 동안에는 그 파일들도 cache에 없으면 못 받기 때문이다.
- 오류: 해당 없음.
- 방문자에게 보이는 글자에는 '서버'라고 쓴다 (DR-9).
- 점검 화면에 공지 내용을 싣지 않는다. Worker는 콘텐츠 폴더를 볼 수 없고, 공지 데이터 파일이 cache에 남아 있다는 보장이 없다.

#### 4.12.4 시퀀스

서버가 내려가 있을 때 방문 (UC-12).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant W as Worker
  participant C as edge cache
  participant T as Tunnel
  V->>W: GET /kr/blog/dev/git/x/
  W->>C: fetch(request)
  alt cache에 있음
    C-->>W: 200
    W-->>V: 200 (그대로)
  else cache에 없음
    C->>T: 서버로
    T-->>C: 530 (Tunnel 끊김)
    C-->>W: 530
    alt 대비 hostname이 있고 추가 노드가 답함 (2026-11-29 추가)
      W->>C: fetch(대비 hostname, 비밀 헤더)
      C-->>W: 200
      W-->>V: 200 (Location의 host를 kibotos.dev로)
    else 대비 hostname이 없거나 추가 노드도 못 답함
      W-->>V: 503 점검 화면, Retry-After
    end
  end
```
