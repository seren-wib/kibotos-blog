## 9. 보안과 개인정보

- 해시: 해당 없음. 계정과 비밀번호가 없다.
- 암호화: 방문자와 Cloudflare 사이는 HTTPS다. HTTP 요청은 edge가 HTTPS로 301을 준다 (NFR-8). Cloudflare와 서버 사이는 `cloudflared`가 연 Tunnel 연결(암호화됨) 안으로 지나간다. 서버 안에서 `cloudflared`, nginx, Next.js 사이는 loopback의 HTTP다.
- 시크릿: 레포에는 시크릿, 토큰, 내부 호스트 이름, 내부 주소가 없다 (NFR-11). 서버의 시크릿은 Cloudflare API token(cache 비우기 권한만)과 Tunnel 자격 증명 둘이고, 서버의 환경 변수 파일과 `cloudflared` 설정 폴더에만 있다 (10절). (2026-11-29 추가) 추가 노드가 있으면 노드로 가는 SSH 키가 기본 노드에, 같은 Tunnel 자격 증명이 추가 노드에 하나 더 있다. Worker를 배포하는 Cloudflare token은 서버가 아니라 운영자의 개발 기기에만 있다. `NEXT_PUBLIC_`으로 시작하는 값은 브라우저에 나가는 공개 값이다. CI는 secret scan과 사설 주소 대역 패턴 검사를 돌린다.
- 로그 규칙: 서버는 방문자 데이터를 쌓지 않는다 (DR-12). nginx의 access log는 끈다. Next.js 프로세스의 출력은 systemd journal로 가고 요청 단위 기록을 남기지 않는다. 배포 명령의 출력에는 환경 변수 값을 찍지 않는다.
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
- 점검 화면(4.12)은 이 서버의 응답이 아니라 Worker의 응답이다. script와 외부 파일이 없는 HTML이고, Worker가 `default-src 'none'; style-src 'unsafe-inline'; img-src data:` CSP를 붙인다. (2026-11-29 추가)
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

`includeSubDomains`는 archive.kibotos.dev에도 걸린다. archive도 HTTPS로만 열리므로 문제가 없다.

### 9.3 개인정보

- 서버는 쿠키를 굽지 않는다 (NFR-13). 요청마다 그리는 페이지가 없어 `Set-Cookie`를 붙일 코드 자체가 없다.
- 방문 분석은 둘이다. Cloudflare Web Analytics는 쿠키와 브라우저 저장소를 쓰지 않고 개인을 식별하지 않는 집계만 하며 동의와 무관하게 돈다. GA4는 쿠키 `_ga`, `_ga_<측정 ID>`를 쓰고 동의를 수락한 방문자에게만 돈다 (NFR-30, DR-12, 4.10.13). (2026-11-29 변경. 이전에는 Cloudflare Web Analytics 하나였다. 둘을 같이 두기로 했다. SRS 7.1)
- 브라우저 저장소에는 6.5의 키만 둔다.
- (2026-11-29 추가) 광고 단위를 켜면 AdSense script가 방문자 브라우저에 쿠키를 쓸 수 있다. 그래서 개인정보 동의를 수락한 방문자에게만 script를 붙인다 (4.10.12, DR-12). 광고 설정 값이 없는 동안에는 누구에게도 script가 나가지 않는다. (같은 날 변경. 이전에는 DR-12와 부딪치고 SRS 7.2 미결이라고 적었다)
- (2026-11-29 추가) 수집하는 데이터는 `src/data/privacy/collected.ts` 한 곳에 적고 개인정보처리방침이 그것을 보여준다 (4.10.11, DR-17).
- 플레이그라운드에서 C나 C++을 실행하면 편집기의 코드가 Compiler Explorer로 나간다. 화면이 그 사실을 알린다 (FR-161).
- 댓글을 쓰는 방문자의 GitHub 계정 정보는 giscus와 GitHub이 다루고 이 서버를 지나지 않는다.

### 9.4 서버

- 공유기에 들어오는 포트를 열지 않는다 (NFR-9). 서버의 nginx와 Next.js는 loopback 주소에만 붙는다.
- 서버에는 임의 코드를 실행하는 경로가 없다. 플레이그라운드는 전부 브라우저나 Compiler Explorer에서 돈다.
- 콘텐츠 폴더의 mdx는 빌드 때 코드로 실행된다(mdx는 JavaScript 표현식을 담을 수 있다). 콘텐츠 폴더에 쓸 수 있는 사람은 글쓴이뿐이고, 글쓴이는 운영자와 같은 사람이다. 다른 사람의 글을 받게 되면 mdx를 그대로 빌드하지 않도록 다시 설계한다.
- (2026-11-29 추가) 공지의 본문은 빌드 때 HTML 문자열이 되어 브라우저에서 그대로 그려진다. 공지를 쓸 수 있는 사람이 운영자뿐이라 거르지 않는다. 위 mdx와 같은 조건이다.
- (2026-11-29 추가) 추가 노드(Google Cloud VM)도 들어오는 포트를 열지 않는다. `cloudflared`가 나가는 연결만 열고, 운영 접속은 서버 구축 작업이 만든 원격 접속 경로로만 한다. 노드에는 콘텐츠 폴더 원본, 레포 clone, Cloudflare API token을 두지 않는다.
- (2026-11-29 추가) 추가 노드의 대비 hostname은 공개 DNS에 있다. Cloudflare WAF 사용자 정의 규칙이 Worker가 붙이는 비밀 헤더(`X-Kibotos-Fallback`) 없이 온 요청을 막는다 (4.9.6, 4.12.2). 비밀 값은 Worker secret과 WAF 규칙에만 있고 레포에 없다 (NFR-11). 막지 않으면 그 hostname으로 운영과 같은 사이트가 다른 이름으로 열린다.
