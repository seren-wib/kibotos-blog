## 3. 스파이크

SPMP 위험 표가 설계 전에 확인하라고 적은 것들이다. 3.1과 3.2는 돌렸고, 3.3과 3.4는 2026-11-29에 더한 것이라 질문만 있다. (2026-11-29 변경. 이전에는 "두 가지다"라고 적었다) 코드는 `spikes/<이름>/`에 있고, 각 README 첫머리에 질문과 답이 있다. 의존 패키지 버전을 올리면 다시 돌린다.

### 3.1 창 route (`spikes/window-routes/`)

- 질문: Next.js App Router에서 글이 자기 주소를 가진 정적 페이지이면서, 홈에서 열면 intercepting route로 창이 될 수 있는가. Vercel이 아니라 `next build` + `next start`에서 되는가. 글 주소로 직접 들어온 첫 HTML에 본문이 있는가 (FR-33, FR-35, FR-119).
- 결론: **된다. 글 페이지와 가로챈 route가 둘 다 빌드 때 정적으로 만들어지고, 글 주소의 첫 HTML에 본문 전체가 있으며, 홈에서 글을 열 때 문서 요청이 0건이다. 검사 62개 중 62개가 통과했다.** (2026-11-29 변경. 처음 실행은 38개였고, 같은 날 설계 리뷰 뒤 404, 카테고리 route, 이미지 폴더 연결, 옛 chunk 검사 24개를 더했다)
- 방법: Next.js 16.4.6, React 19.3.1, `@mdx-js/mdx` 3.1.1, Node.js 24.19.0, Windows 11에서 `next build` 뒤 `next start`(포트 3210). 브라우저 검사는 `playwright-core` 1.65.1로 설치된 Chrome을 몰았다. 콘텐츠는 fixture 글 4편(KR 2, EN 2)과 그림 1장이고 환경 변수가 가리키는 폴더에서 mdx를 직접 읽어 컴파일했다(contentlayer 없음). Cloudflare는 끼우지 않았다. 2026-11-29 실행. 이미지 폴더 연결, 옛 chunk, 404의 HTTP 응답은 같은 날 노트북 서버(Ubuntu Server 26.04, Node.js 22.22.1)에서도 `curl`로 다시 확인했다(symlink 이미지 200과 `immutable` header, 옛 chunk 200, `/kr/nope/`와 `/foo.php` 404).
- 결과:

| 단계 | 확인 | 결과 |
| --- | --- | --- |
| 정적 생성 | 글 페이지와 가로챈 글 route가 prerender 목록에 있다 | 2 / 2 통과 |
| 첫 HTML | 글 주소가 200이고 HTML에 마지막 문단과 셸이 있다. `Cache-Control: s-maxage=31536000`이 붙고 `Set-Cookie`가 없다 | 5 / 5 통과 |
| 상태 코드 | 끝 슬래시 없는 주소는 308 한 번, 없는 slug는 404 | 2 / 2 통과 |
| `proxy.ts` (자체 호스팅) | `/`가 `ko-KR`이면 `/kr/`, `en-US`이거나 헤더가 없으면 `/en/`으로 307. 언어 접두사 없는 주소는 끝 슬래시가 있든 없든 308 한 번에 `/kr/...` | 5 / 5 통과 |
| 설정 redirect | 옛 블로그 형식(`redirects()`) 규칙 2개가 끝 슬래시 있는 주소와 없는 주소 모두 308 한 번 | 4 / 4 통과 |
| 404 (2026-11-29 추가) | 어느 route에도 안 맞는 주소 5개(`/kr/nope/`, `/kr/a/b/c/`, `/kr/blog/dev/git/nope/`, `/kr/blog/nope/`, `/kr/foo.php`)가 404다. `[locale]` 밖의 `/foo.php`는 `global-not-found`로 404다. 글 페이지에는 오류 대화상자가 그려지지 않는다. 404에 `Set-Cookie`가 없다 | 8 / 8 통과 |
| 이미지와 옛 chunk (2026-11-29 추가) | 연결한 `public/static/images`의 그림이 200이고 `headers()`의 `Cache-Control`이 붙는다. 앞 빌드에서 `.next/static`에 복사해 둔 chunk가 200이고 `immutable`이다. 카테고리 주소의 첫 HTML에 그 안 글 링크가 전부 있다 | 5 / 5 통과 |
| RSC 요청 | `_rsc` query 없는 RSC 요청은 query가 붙은 주소로 307. 브라우저가 보낸 RSC 요청이 전부 `_rsc` query를 가진다(처음 실행 5건, 카테고리 검사를 더한 뒤 7건) | 2 / 2 통과 |
| JavaScript 끔 | 글 주소에서 마지막 문단이 보인다 (NFR-19) | 1 / 1 통과 |
| 홈에서 글 열기 | 주소가 글 주소로 바뀌고, 문서 요청이 0건이고, 셸 상태가 유지되고, 홈이 뒤에 남는다. 창 내용은 가로챈 route다 | 5 / 5 통과 |
| 창 여러 개 | 둘째 글을 열어도 첫 창이 남고 주소는 새 창을 따른다. 뒤로 가기가 주소를 한 단계씩 되돌리고 문서를 다시 받지 않는다 | 4 / 4 통과 |
| 직접 진입 | 글 주소로 들어오면 셸 안에 전체 페이지가 나온다. 거기서 다른 글을 열면 창으로 뜨고 들어온 페이지가 남는다 | 2 / 2 통과 |
| 폴더 창 (2026-11-29 추가) | 홈에서 카테고리를 열면 가로챈 폴더 창이 뜨고 주소가 바뀐다. 폴더 창 안에서 글을 열면 글 창이 하나 더 뜨고 폴더 창이 남는다. 그동안 문서 요청이 0건이다. 뒤로 가기는 폴더 주소로 돌아온다. 카테고리 주소로 직접 들어오면 셸 안에 폴더 페이지가 나온다 | 5 / 5 통과 |
| 404 화면 (2026-11-29 추가) | 위 404 주소 5개에서 셸과 오류 대화상자가 브라우저에 보인다. JavaScript를 끄면 대화상자가 없다(기록용) | 6 / 6 통과 |
| 도구 창 주소 | `history.pushState`로 `/kr/glossary/`로 바꾸면 셸이 새 pathname을 보고, 어떤 종류의 요청도 0건이다. 뒤로와 앞으로도 요청 0건이다. 같은 주소로 직접 들어오면 200이다 | 6 / 6 통과 |

  클릭부터 본문 표시까지는 localhost에서 출력을 본 7번의 실행에서 65, 79, 49, 77, 49, 53, 79 ms였다. 글이 작고 CDN이 없어 NFR-2의 측정값은 아니다.

- 설계에 반영한 사실:
  1. parallel route 슬롯은 살아 있는 router 경계다. 슬롯 노드를 보관해도 옛 route가 남지 않고 가장 새 route로 다시 그려진다. 그래서 가로챈 페이지가 서버에서 그린 본문을 client 쪽 창 저장소에 넘기고(`RouteWindow`), 저장소가 창마다 하나씩 보관한다. 첫 구현(슬롯 노드를 pathname으로 보관)은 둘째 글을 열자 첫 창의 내용이 둘째 글로 바뀌어 실패했다.
  2. Next.js의 끝 슬래시 redirect는 `proxy.ts`보다 먼저 돈다. 언어 접두사도 끝 슬래시도 없는 옛 주소는 두 번 redirect된다. `skipTrailingSlashRedirect: true`를 켜고 `proxy.ts`가 둘을 한 번에 고친다 (FR-164). 이때 `Location`은 `NextURL`이 아니라 일반 `URL`로 만든다. `NextURL`은 요청에 끝 슬래시가 없으면 끝 슬래시를 떼어 버린다.
  3. `next.config`의 `redirects()`는 `skipTrailingSlashRedirect`를 켜도 끝 슬래시 있는 주소와 없는 주소를 둘 다 한 번에 보낸다. 옛 블로그의 규칙 형식을 그대로 옮길 수 있다 (FR-130).
  4. prerender된 페이지는 `next start`가 `Cache-Control: s-maxage=31536000`을 붙인다. CDN이 이 값을 따르면 배포로 cache를 비울 때까지 edge에 남는다.
  5. RSC payload는 HTML과 같은 path를 쓰지만 `_rsc` query가 다르다. 주소(query 포함)로 cache를 나누는 CDN에서 HTML과 섞이지 않는다.
  6. `history.pushState`로 pathname을 바꾸는 것만으로 `usePathname()`이 따라오고 서버 요청이 없다. 도구 창 주소를 query가 아니라 path로 잡을 수 있다 (FR-151, FR-152).
  7. 환경 변수로 받은 폴더를 읽으면 Turbopack이 프로젝트 전체를 trace한다고 경고한다. `path.resolve` 호출에 `/*turbopackIgnore: true*/` 주석을 붙인다.
  8. (2026-11-29 추가) `app/[locale]/not-found.tsx`만으로는 어느 route에도 안 맞는 주소에 쓰이지 않는다. 그 파일을 둔 상태에서 위 404 주소 4개가 셸 없는 Next.js 기본 404를 냈다. catch-all `app/[locale]/[...rest]/page.tsx`가 `notFound()`를 부르면 셸 안에 대화상자가 그려진다. 대화상자는 RSC payload로 와서 hydration 뒤에 보인다. `[locale]` 밖의 점이 든 주소는 `app/global-not-found.tsx`(실험 기능 `globalNotFound`)가 서버에서 그린다.
  9. (2026-11-29 추가) `next start`는 `public/` 안의 junction(Windows)과 symlink(Linux)를 따라가 그림을 내보내고, `headers()`가 그 응답의 `Cache-Control`을 바꾼다.
  10. (2026-11-29 추가) `.next/static`에 다른 빌드의 파일을 넣어 두면 `next start`가 그 파일도 `immutable` header로 준다. 옛 chunk를 남기는 데 nginx 규칙이 필요 없다 (4.9.2).
  11. (2026-11-29 추가) 카테고리 route도 글 route와 같은 방식으로 가로채진다. 폴더 창 안에서 연 글은 또 하나의 창이 된다. 상위 카테고리 route는 같은 방식이라 따로 확인하지 않았다.
- 남은 선택: 없다. 실제 글 수(209편)에서의 빌드 시간과 창 열기 시간(NFR-2)은 구현 뒤에 잰다.

### 3.2 서버 노출 (`spikes/server-exposure/`)

- 질문: Cloudflare Tunnel로 공유기 포트를 열지 않고 HTTPS가 붙는가 (NFR-8, NFR-9). 서버가 꺼졌을 때 edge cache가 200을 주는가 (NFR-5). `/`에서 `Accept-Language`로 307을 edge에서 보낼 수 있는가 (FR-129, FR-172). 전부 무료 플랜에서 되는가 (NFR-26).
- 결론: **된다. 무료 플랜에서 시험용 hostname이 Tunnel로 HTTPS 200을 주고, 서버의 앱과 `cloudflared`를 둘 다 내린 상태에서 cache된 주소는 200(HIT), `/`는 언어에 맞는 307을 준다. cache에 없는 주소는 530이 나간다. 계정 단계 검사 8개 중 7개가 통과했고, 서버를 내린 뒤 24시간을 버티는지는 측정 중이다.** (2026-11-29 변경. 처음에는 계정 단계를 돌리기 전이라 전부 확인 전이라고 적었다. 돌린 뒤 이 결론에 "4개 중 3개"라고 잘못 적었고, 같은 날 아래 표와 README의 칸 나눔에 맞춰 8개로 바로잡았다)
- 방법: 2026-11-29에 Cloudflare 공식 문서(developers.cloudflare.com)를 읽었다. 로컬에서 되는 확인은 3.1에서 했다(서버 쪽 307, `Cache-Control`, `_rsc`). 같은 날 소유자 승인을 받아 계정 단계를 돌렸다: 노트북 서버(Ubuntu Server 26.04)에 `cloudflared` 2026.11.2와 Node.js 22.22.1을 깔고 `spikes/window-routes`를 loopback 3210 포트에 띄웠다. Cloudflare 무료 플랜 계정에서 Tunnel 하나, 시험용 subdomain 하나(apex는 건드리지 않았다), 그 hostname만 거는 Cache Rule 1개와 Single Redirect 2개를 넣었다. 밖에서의 확인은 다른 기기에서 `curl`로 했고 요청은 전부 같은 edge 위치 한 곳으로 갔다. 넣은 값과 검사 번호는 `spikes/server-exposure/README.md`에 있고, 아래 "계정" 행이 그 검사 1 ~ 8과 하나씩 맞는다.
- 결과:

| 단계 | 확인 | 결과 |
| --- | --- | --- |
| 문서: Tunnel | 모든 플랜에서 쓸 수 있고, 서버에서 나가는 연결만 쓴다(포트 7844, TCP와 UDP). hostname은 `<UUID>.cfargotunnel.com` CNAME으로 Tunnel에 붙고 방문자 쪽 인증서는 Universal SSL이 자동으로 낸다 | 문서 확인 |
| 문서: HTML cache | HTML은 기본으로 cache되지 않는다. Cache Rule의 "Eligible for cache"로 켠다. 무료 플랜은 Cache Rule 10개다. 서버가 보낸 `s-maxage`를 edge가 따른다 | 문서 확인 |
| 문서: 서버가 꺼졌을 때 | edge에 fresh한 cache가 있으면 HIT로 답한다. 다만 cache 보존은 보장되지 않는다(인기와 cache 크기에 따라 밀려난다). Cache Reserve는 유료다. cache가 없는 주소는 Tunnel이 끊기면 오류 1033(530)이 나간다 | 문서 확인 |
| 문서: stale 응답 | `stale-if-error`는 `s-maxage`가 있으면 무시된다. Always Online은 모든 플랜에 있지만 발동 조건이 520 ~ 527로 적혀 있고 Tunnel이 끊긴 530이 들어가는지는 문서에 없다 | 문서 확인, 일부 불명 |
| 문서: `/` redirect | Single Redirect는 무료 플랜 10개, 상태 코드 307을 쓸 수 있고 조건에 요청 헤더를 쓸 수 있다. `http.request.accepted_languages` 필드는 Transform Rules 전용이라 못 쓰고 `http.request.headers["accept-language"]`로 써야 한다 | 문서 확인 (동작은 아래 계정 단계) |
| 문서: cache 비우기 | 전체 비우기와 주소별 비우기가 모든 플랜에서 API로 된다. 무료 플랜 전체 비우기는 분당 5회다 | 문서 확인 |
| 문서: Web Analytics | 쿠키와 localStorage를 쓰지 않는다. `history.pushState`를 감지해 화면 전환을 센다. script는 `static.cloudflareinsights.com`, 수동 설치 때 보고 주소는 `cloudflareinsights.com`이다 | 문서 확인 |
| 로컬: 서버 쪽 307 | `next start`의 `proxy.ts`가 `Accept-Language`로 307을 준다 | 통과 (3.1) |
| 계정 1: Tunnel로 HTTPS | 시험용 hostname이 밖에서 HTTPS 200을 준다. 공유기 설정은 바꾸지 않았고 `cloudflared`의 사전 점검이 QUIC과 HTTP/2 나가는 연결 통과를 찍었다. 집 공인 주소의 80, 443 포트 스캔은 하지 않았다 | 통과 (포트 스캔은 안 쟀다, 12.2) |
| 계정 2: cache | Cache Rule을 넣기 전에는 `cf-cache-status: DYNAMIC`, 넣은 뒤에는 첫 요청 MISS, 둘째와 셋째 요청 HIT다 | 통과 |
| 계정 3: 앱만 내림 | 앱 프로세스만 내린 상태에서 미리 받아 둔 주소 3개가 200(HIT)이고 HTML에 본문이 있다. cache에 없는 주소는 502다 | 통과 |
| 계정 4: 앱과 `cloudflared`를 내림 | 둘 다 내린 상태에서 미리 받아 둔 주소 3개가 200(HIT)이고 HTML에 본문이 있다. cache에 없는 주소는 530이다 | 통과 |
| 계정 5: edge의 307 | `any(http.request.headers["accept-language"][*] contains "ko")` 조건의 Single Redirect가 무료 플랜에서 검증을 통과해 배포됐다. 서버가 켜져 있을 때, 앱만 내렸을 때, 둘 다 내렸을 때 모두 `/`가 `ko-KR`이면 `/kr/`, `en-US`이거나 헤더가 없으면 `/en/`으로 307이다 (9 / 9) | 통과 |
| 계정 6: 307이 cache되지 않는지 | cache에 없는 주소에 `_rsc` 없는 RSC 요청을 먼저 보내면 307이고 `cf-cache-status: BYPASS`다. 바로 뒤 일반 요청은 200 HTML(MISS)이다. `/`의 307은 edge 규칙이 답해 cache를 거치지 않는다 | 통과 |
| 계정 7: cache된 HTML과 `rsc` 헤더 | HTML이 cache된 글 주소에 `rsc: 1` 헤더만 붙여 요청하면 같은 HTML이 200(HIT)으로 나간다(측정 단계 1 ~ 4의 `probe.log`) | 통과 (기록용. 설계 반영은 아래 5) |
| 계정 8: 24시간 뒤 cache | 둘 다 내린 채로 1시간, 6시간, 24시간 뒤에 같은 주소를 다시 받는다 | 측정 중 |
| 관찰: 브라우저 cache 시간 | 서버가 `s-maxage=31536000`만 보냈는데 edge 응답은 `max-age=14400, s-maxage=31536000`이었다(2026-11-29, 측정 대상 밖 주소 `/en/`). 계정의 Browser Cache TTL이 기본값(4시간)이라 붙인 것이다 | 기록 (4.9.3에 반영) |

  통과 수: 문서 확인 7개, 로컬 1 / 1 통과, 계정 7 / 8 통과, 1개 측정 중.

- 설계에 반영한 사실:
  1. 서버가 꺼졌을 때 버티는 것은 edge의 fresh cache뿐이다. stale 응답에 기대지 않는다. 그래서 HTML의 edge TTL을 길게 두고(서버가 보내는 `s-maxage=31536000`을 따른다) 배포 때 cache를 전부 비운다.
  2. cache는 한 번 요청된 주소만, 그 요청을 받은 edge 위치에만 생긴다. 배포 명령이 cache를 비운 뒤 사이트맵의 주소를 한 번씩 받아 채운다. 그래도 보존은 보장되지 않으므로 NFR-5의 "버티는 시간"은 약속이 아니라 측정으로 정한다 (12.2).
  3. `/`의 언어 redirect는 edge의 Single Redirect 규칙 두 개로 한다. 서버의 `proxy.ts`에도 규칙을 둬서 edge 규칙이 없는 환경에서도 307이 나온다. 두 규칙은 한국어를 가르는 조건이 다르다(아래 7).
  4. 방문 분석 script는 직접 넣는다(수동 설치). 자동 주입은 끈다. 테스트가 beacon 요청을 볼 수 있고 CSP 출처가 코드에 드러난다.
  5. HTML이 cache된 주소는 `rsc` 헤더가 붙은 요청에도 같은 HTML을 준다(계정 7). edge가 `Vary: rsc`를 보지 않기 때문이다. Next.js의 브라우저 쪽 코드는 RSC 요청에 언제나 `_rsc` query를 붙이므로(3.1) 실제 화면 전환은 다른 cache 항목을 쓴다. `_rsc` query를 cache key에서 빼는 설정을 넣으면 안 된다.
  6. cache에 없는 주소는 서버가 꺼지면 Cloudflare의 오류 화면(502나 530)이 나간다. Always Online 없이도 cache된 주소는 Tunnel이 끊긴 상태에서 HIT로 나갔다.
  7. edge 규칙의 `contains "ko"`는 헤더 값에 `ko`가 들어 있는지를 본다. 서버 `proxy.ts`의 규칙(언어 코드가 `ko`이거나 `ko-`로 시작)보다 느슨하다. 다른 언어 코드에 `ko`가 들어 있는 경우는 드물어 그대로 쓴다.
  8. (2026-11-29 추가) 계정의 Browser Cache TTL은 "Respect Existing Headers"로 둔다. 기본값이면 edge가 `max-age`를 붙여 브라우저가 옛 HTML과 데이터 파일을 4시간 쓴다.
- 남은 선택: 24시간 측정이 끝나면 NFR-5의 목표를 지키는지 적는다. 못 버티면 목표를 낮추거나 Always Online을 켠다 (12.2). edge의 307이 됐으므로 Workers 안은 쓰지 않는다. 시험용 hostname, 규칙, Tunnel은 측정이 끝나면 지운다.

### 3.3 점검 화면 Worker (`spikes/maintenance-worker/`, 돌리기 전)

2026-11-29 추가.

- 질문: Cloudflare Workers 무료 플랜에서 Worker 하나가 (1) 서버가 떠 있을 때 응답을 바꾸지 않고, (2) edge cache에 있는 주소는 서버가 꺼져 있어도 200을 그대로 주고, (3) cache에 없는 주소는 503 점검 화면을 5초 안에 주는가 (FR-232, FR-237, NFR-5, NFR-33).
- 결론: **아직 없다. 돌리기 전이다.**
- 방법 (계획): 3.2에서 쓴 시험용 hostname에 Worker route를 붙인다. apex(`kibotos.dev`)는 건드리지 않는다. 서버 프로세스를 내린 상태와 `cloudflared`를 내린 상태를 따로 본다.
- 확인할 것:

| 단계 | 확인 |
| --- | --- |
| 1 | Worker 안의 `fetch(request)`가 zone의 Cache Rule을 타는지. `cf-cache-status`가 Worker를 붙이기 전과 같은지 |
| 2 | Next.js 프로세스만 내렸을 때(nginx 502)와 `cloudflared`를 내렸을 때(530) Worker가 받는 상태 코드 |
| 3 | 2의 두 경우에 점검 응답이 오기까지 걸린 시간 |
| 4 | Single Redirect(`/`의 언어 redirect)가 Worker보다 먼저 도는지 |
| 5 | Worker가 던졌을 때 `ctx.passThroughOnException()`으로 원래 응답이 나가는지. route의 Fail open은 하루 한도를 넘었을 때의 설정이라 따로 본다 |
| 6 | 하루 요청 수. 무료 한도는 하루 10만 건이다 (문서 값, 확인 전) |
| 7 | Cloudflare의 사용자 정의 오류 화면 기능을 무료 플랜에서 쓸 수 있는지, 5xx뿐 아니라 Tunnel이 끊겼을 때의 1xxx 오류(1033)도 덮는지. 된다면 Worker 없이 같은 일을 할 수 있다 |

- 설계에 반영한 사실: 없다. 4.12는 이 스파이크 전의 설계다.
- 남은 선택: 1이 안 되면 Worker 안에서 Cache API를 직접 쓰거나, 7의 기능으로 바꾼다.

### 3.4 노드 둘 (`spikes/tunnel-replica/`, 돌리기 전)

2026-11-29 추가.

- 질문: Tunnel 하나에 `cloudflared`를 두 곳(노트북 서버, Google Cloud VM)에서 붙였을 때 (1) 요청이 두 곳으로 어떻게 나뉘고, (2) 한쪽 `cloudflared`를 멈추는 동안 실패하는 요청이 없으며, (3) 노트북에서 빌드한 release를 VM에 보내 그대로 띄울 수 있는가 (FR-238 ~ FR-240, NFR-36).
- 결론: **아직 없다. 돌리기 전이다.** 서버 구축 작업이 VM을 만든 뒤에 돌린다.
- 확인할 것:

| 단계 | 확인 |
| --- | --- |
| 1 | 두 노드가 붙은 상태에서 요청 1,000건이 노드마다 몇 건씩 갔는지 |
| 2 | 한 노드의 `cloudflared`를 멈추는 동안 1초 간격 요청의 5xx 건수. `cloudflared`가 진행 중이던 요청을 끝내고 나서 끝나는지 |
| 3 | 노트북에서 만든 `.next`와 `public`을 VM에 `rsync`하고 `npm ci --omit=dev` 뒤 `next start`가 뜨는지. 두 기기의 CPU 구조와 Node.js 버전 |
| 4 | VM을 띄워 둔 하루의 Google Cloud 청구액. 한 달로 치면 10달러 한도(SPMP 8.1) 안인지 |

- 설계에 반영한 사실: 없다. 4.9.6은 이 스파이크 전의 설계다.
- 남은 선택: 1에서 요청이 한 노드로 몰리면 이 구조로는 자원 부족을 덜 수 없다. 그때는 유료 load balancer를 쓰거나 노드를 집 서버로만 늘리는 쪽을 다시 정한다.
