## 9. 보안과 개인정보

- 해시: 해당 없음. 계정과 비밀번호가 없다.
- 암호화: 방문자와 Cloudflare 사이는 HTTPS다. HTTP 요청은 edge가 HTTPS로 301을 준다 (NFR-8). Cloudflare와 cluster 사이는 `cloudflared`가 연 Tunnel 연결(암호화됨) 안으로 지나간다. cluster 안에서 `cloudflared`, Gateway, 블로그 Pod 사이의 구간은 seren-infra SDD(Cilium)가 정한다. 블로그 Pod는 그 구간에서 HTTP를 받는다 (FR-279). (2026-11-30 변경. 이전에는 "서버 안에서 `cloudflared`, nginx, Next.js 사이는 loopback의 HTTP다")
- 시크릿: 레포에는 시크릿, 토큰, 내부 호스트 이름, 내부 주소가 없다 (NFR-11). 블로그의 시크릿은 둘이다: Cloudflare API token(cache 비우기 권한만, cache 비우기 Job이 쓴다)과 GHCR push token(`write:packages`만, 빌드 Job의 `push` container만 쓴다). 둘 다 seren-infra 레포 `projects/kibotos-blog/manifests/`의 SOPS Secret(age로 암호화)에 있고 cluster 안에서만 풀린다 (10절). 블로그 image에는 시크릿이 없다 (NFR-42). image의 모든 layer에 대한 secret scan(gitleaks)은 CI가 fixture로 빌드한 image와 리허설의 실제 image에서 돈다(STP). `NEXT_PUBLIC_`으로 시작하는 값은 브라우저에 나가는 공개 값이다. CI는 secret scan과 사설 주소 대역 패턴 검사를 돌린다. (2026-11-30 변경. 이전에는 서버의 환경 변수 파일과 `cloudflared` 설정 폴더의 시크릿 둘, 추가 노드용 SSH 키와 Tunnel 자격 증명, 운영자 개발 기기의 Worker 배포 token을 적었다. Tunnel 자격 증명과 Worker 배포 token은 seren-infra로 옮겼고, SSH 키는 노드 명령과 함께 없어졌다) (2026-11-30 정정. 이전에는 GHCR push token을 빌드 Job의 `image` container만 쓴다고 적었다. Secret `ghcr-push`는 `push` container에만 있다)
- 로그 규칙: cluster는 방문자 데이터를 쌓지 않는다 (DR-12, NFR-44). 블로그 Pod의 stdout에는 요청 단위 기록을 남기지 않는다(`next start`의 기본 출력은 시작과 오류뿐이다). Gateway의 access log와 Hubble L7 flow는 블로그 route에서 끈다. 이것은 seren-infra가 지키고 블로그는 contract 값 `route.accessLog: false`, `route.l7Flow: false`로 요구한다 (10절). 빌드 Job과 cache 비우기 Job의 log에는 환경 변수 값을 찍지 않는다. (2026-11-30 변경. 이전에는 "nginx의 access log는 끈다. Next.js 프로세스의 출력은 systemd journal로 간다")
- CSP: 아래 표에서 만든 값 하나를 모든 응답에 붙인다 (NFR-10).

### 9.1 Content-Security-Policy

| 지시문 | 값 | 이유 |
| --- | --- | --- |
| `default-src` | `'self'` | |
| `script-src` | `'self' 'unsafe-inline' 'wasm-unsafe-eval' https://giscus.app https://static.cloudflareinsights.com` | `'unsafe-inline'`은 Next.js가 HTML에 넣는 inline script(RSC payload)와 화면 모드 초기화 script 때문이다. `'wasm-unsafe-eval'`은 sql.js와 Pyodide 때문이다 |
| `style-src` | `'self' 'unsafe-inline'` | KaTeX와 창 위치의 inline style |
| `img-src` | `'self' data: blob:` | 바탕 장면 그림, 로고, 커서도 전부 이 사이트의 파일이다 |
| `font-src` | `'self'` | 글꼴을 전부 자체 호스팅한다 |
| `connect-src` | `'self' https://godbolt.org https://cloudflareinsights.com` | Compiler Explorer, 방문 분석 보고 |
| `frame-src` | `'self' blob: https://giscus.app` | 댓글, 플레이그라운드의 HTML과 JavaScript 결과 |
| `worker-src` | `'self' blob:` | Pyodide Web Worker |
| `frame-ancestors` | `'none'` | 다른 사이트가 이 사이트를 iframe에 넣지 못한다 |
| `base-uri`, `form-action` | `'self'` | |

- 허용하는 외부 출처는 giscus, Compiler Explorer, Cloudflare Web Analytics 셋이다. Google Fonts는 쓰지 않는다. DotGothic16을 자체 호스팅하기 때문이다 (12.1. NFR-10도 같은 날 Google Fonts를 뺐다). (2026-11-29 변경. 이전에는 "2차에 AdSense 출처를 더한다"고 적었다) 광고 설정 값(`NEXT_PUBLIC_ADSENSE_CLIENT`)이 있는 빌드에서는 `contentSecurityPolicy()`가 위 표에 AdSense 출처를 더한다. 값이 없는 빌드의 CSP는 위 표 그대로다 (FR-229). 더하는 지시문은 `script-src`, `frame-src`, `img-src`, `connect-src`이고, 출처 목록은 사이트 승인 뒤 실제 요청을 보고 정한다 (12.2). 지금 아는 것은 script가 `https://pagead2.googlesyndication.com`에서 온다는 것까지다.
- (2026-11-29 추가) GA4 측정 ID(`NEXT_PUBLIC_GA_MEASUREMENT_ID`)가 있는 빌드에서는 `contentSecurityPolicy()`가 GA4 출처를 더한다: `script-src`에 `https://www.googletagmanager.com`, `img-src`에 `https://www.googletagmanager.com https://*.google-analytics.com`, `connect-src`에 `https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com`. Google의 tag CSP 안내가 "광고 기능 없는 Google Analytics"에 적은 값이다 (developers.google.com/tag-platform/security/guides/csp, 2026-11-29에 읽었다). 그 안내는 `script-src-elem`으로 적었고 이 문서는 `script-src` 하나만 쓰므로 거기에 넣는다. Google의 다른 도움말은 `*.analytics.google.com`도 열라고 적어 둘이 다르다. 실제 요청을 보고 맞춘다 (12.2).
- 점검 화면은 블로그 Pod의 응답이 아니라 seren-infra 점검 Worker의 응답이고, 그 CSP도 seren-infra가 정한다 (4.12). (2026-11-29 추가. 2026-11-30 변경. 이전에는 script와 외부 파일이 없는 HTML에 Worker가 `default-src 'none'; style-src 'unsafe-inline'; img-src data:` CSP를 붙인다고 적었다)
- `'unsafe-inline'`을 nonce로 바꾸지 않는다. nonce는 요청마다 HTML을 새로 그려야 하는데, 이 설계는 HTML을 빌드 때 만들어 edge에 cache한다 (12.1). 방문자가 쓴 글자를 HTML로 그리는 자리가 없다. 댓글은 giscus의 iframe 안에 있고, 플레이그라운드 코드는 `sandbox` iframe과 Web Worker 안에서 돈다.
- 플레이그라운드의 `iframe`은 `sandbox="allow-scripts"`이고 `allow-same-origin`을 주지 않는다. 그 안의 코드는 이 사이트의 저장소와 쿠키에 닿지 못한다 (NFR-12).

### 9.2 그 밖의 응답 헤더

| 헤더 | 값 | 요구사항 |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | NFR-29 |
| `X-Content-Type-Options` | `nosniff` | NFR-29 |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | NFR-29 |
| `X-Frame-Options` | `DENY` | NFR-29 |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | 옛 블로그와 같다 |
| `Access-Control-Allow-Origin` (`/static/giscus/:path*` 한정, 2026-12-01 추가) | `*` | `giscus.app` iframe이 사용자 정의 테마 CSS를 읽어 갈 수 있게 허용한다 (FR-72, FR-111) |

`includeSubDomains`는 archive.kibotos.dev에도 걸린다. archive도 HTTPS로만 열리므로 문제가 없다.

### 9.3 개인정보

- 블로그 Pod는 쿠키를 굽지 않는다 (NFR-13). (2026-11-30 변경. 이전에는 "서버는") zone의 Bot Fight Mode를 꺼 edge도 쿠키를 붙이지 않는다 (4.9.3, NFR-43). 요청마다 그리는 페이지가 없어 `Set-Cookie`를 붙일 코드 자체가 없다.
- 방문 분석은 둘이다. Cloudflare Web Analytics는 쿠키와 브라우저 저장소를 쓰지 않고 개인을 식별하지 않는 집계만 하며 동의와 무관하게 돈다. GA4는 쿠키 `_ga`, `_ga_<측정 ID>`를 쓰고 동의를 수락한 방문자에게만 돈다 (NFR-30, DR-12, 4.10.13). (2026-11-29 변경. 이전에는 Cloudflare Web Analytics 하나였다. 둘을 같이 두기로 했다. SRS 7.1)
- 브라우저 저장소에는 6.5의 키만 둔다.
- (2026-11-29 추가) 광고 단위를 켜면 AdSense script가 방문자 브라우저에 쿠키를 쓸 수 있다. 그래서 개인정보 동의를 수락한 방문자에게만 script를 붙인다 (4.10.12, DR-12). 광고 설정 값이 없는 동안에는 누구에게도 script가 나가지 않는다. (같은 날 변경. 이전에는 DR-12와 부딪치고 SRS 7.2 미결이라고 적었다)
- (2026-11-29 추가) 수집하는 데이터는 `src/data/privacy/collected.ts` 한 곳에 적고 개인정보처리방침이 그것을 보여준다 (4.10.11, DR-17).
- 플레이그라운드에서 C나 C++을 실행하면 편집기의 코드가 Compiler Explorer로 나간다. 화면이 그 사실을 알린다 (FR-161).
- 댓글을 쓰는 방문자의 GitHub 계정 정보는 giscus와 GitHub이 다루고 cluster를 지나지 않는다 (2026-11-30 변경. 이전에는 "이 서버를").

### 9.4 cluster와 빌드

(2026-11-30 변경. 이전 제목은 "서버"였다)

- (2026-11-30 변경) 들어오는 포트를 열지 않는 것(NFR-9)은 seren-infra로 옮겼다. 블로그 Pod는 Service로만 받고 `hostPort`, `NodePort`, `LoadBalancer`를 쓰지 않는다. 블로그 namespace의 NetworkPolicy는 seren-infra의 기본 차단을 따르고, 블로그가 요구하는 들어오는 길은 Gateway → 블로그 Pod 하나, 나가는 길은 빌드 Job → GitHub, GHCR, npm registry와 cache 비우기 Job → Cloudflare API, 블로그 공개 주소뿐이다 (10절 `egressTo`). 블로그 Pod는 밖으로 나가는 요청이 없다. (이전에는 "공유기에 들어오는 포트를 열지 않는다 (NFR-9). 서버의 nginx와 Next.js는 loopback 주소에만 붙는다")
- 블로그 Pod에는 임의 코드를 실행하는 경로가 없다. 플레이그라운드는 전부 브라우저나 Compiler Explorer에서 돈다. (2026-11-30 변경. 이전에는 "서버에는")
- 콘텐츠 폴더의 mdx는 빌드 때 코드로 실행된다(mdx는 JavaScript 표현식을 담을 수 있다). 실행 자리는 빌드 Job의 `build` container다. 그 container에는 GHCR push token이 mount되지 않는다. `image` container에도 없다. token은 그 다음 `push` container에만 있다 (4.9.2의 7단계). 그래도 mdx는 같은 Pod의 작업 폴더에 결과를 쓰므로, 악의적인 mdx는 image 내용을 바꿀 수 있다. 콘텐츠 폴더에 쓸 수 있는 사람은 글쓴이뿐이고, 글쓴이는 운영자와 같은 사람이다. 다른 사람의 글을 받게 되면 mdx를 그대로 빌드하지 않도록 다시 설계한다. (2026-11-30 변경. 이전에는 실행 자리를 적지 않았다) (2026-11-30 정정. 이전에는 token이 다음 `image` container에만 있다고 적었다)
- (2026-11-29 추가) 공지의 본문은 빌드 때 HTML 문자열이 되어 브라우저에서 그대로 그려진다. 공지를 쓸 수 있는 사람이 운영자뿐이라 거르지 않는다. 위 mdx와 같은 조건이다.
- (2026-11-30 추가) 빌드 Job의 `image` container는 BuildKit rootless다. root가 아니고 privileged도 아니지만, user namespace를 만들기 위해 seccomp를 `Unconfined`로 둔다. AppArmor profile은 `Localhost` `rootlesskit`이다. 이 예외는 namespace `kibotos-blog-build`의 `image` container뿐이다. namespace `kibotos-blog`의 Pod Security는 `restricted`이고 AppArmor `Unconfined`를 허용하지 않는다. 같은 Job의 `push` container는 `restricted`이고 seccomp와 AppArmor 예외가 없다 (12.1). (2026-11-30 정정. 이전에는 seccomp와 AppArmor profile을 둘 다 `Unconfined`로 두고, 블로그 namespace의 Pod Security 설정이 이것을 허용해야 한다고 적었다. seren-infra PR #66 뒤 인프라 Lead 확인)
- (2026-11-29 추가로 있던 추가 노드의 포트와 대비 hostname의 WAF 규칙 두 줄은 2026-11-30에 뺐다. 장애 대비 노드와 대비 hostname이 없어졌다)
