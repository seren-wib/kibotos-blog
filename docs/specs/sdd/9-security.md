## 9. 보안과 개인정보

- 해시: 해당 없음. 계정과 비밀번호가 없다.
- 암호화: 방문자와 Cloudflare 사이는 HTTPS다. HTTP 요청은 edge가 HTTPS로 301을 준다 (NFR-8). Cloudflare와 서버 사이는 `cloudflared`가 연 Tunnel 연결(암호화됨) 안으로 지나간다. 서버 안에서 `cloudflared`, nginx, Next.js 사이는 loopback의 HTTP다.
- 시크릿: 레포에는 시크릿, 토큰, 내부 호스트 이름, 내부 주소가 없다 (NFR-11). 서버의 시크릿은 Cloudflare API token(cache 비우기 권한만)과 Tunnel 자격 증명 둘이고, 서버의 환경 변수 파일과 `cloudflared` 설정 폴더에만 있다 (10절). `NEXT_PUBLIC_`으로 시작하는 값은 브라우저에 나가는 공개 값이다. CI는 secret scan과 사설 주소 대역 패턴 검사를 돌린다.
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

- 허용하는 외부 출처는 giscus, Compiler Explorer, Cloudflare Web Analytics 셋이다. NFR-10이 허용한 Google Fonts는 쓰지 않는다. DotGothic16을 자체 호스팅하기 때문이다 (12.1). 2차에 AdSense 출처를 더한다 (FR-149).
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
- 방문 분석은 Cloudflare Web Analytics다. 쿠키와 브라우저 저장소를 쓰지 않고 개인을 식별하지 않는 집계만 한다 (NFR-30, DR-12).
- 브라우저 저장소에는 6.5의 키만 둔다.
- 플레이그라운드에서 C나 C++을 실행하면 편집기의 코드가 Compiler Explorer로 나간다. 화면이 그 사실을 알린다 (FR-161).
- 댓글을 쓰는 방문자의 GitHub 계정 정보는 giscus와 GitHub이 다루고 이 서버를 지나지 않는다.

### 9.4 서버

- 공유기에 들어오는 포트를 열지 않는다 (NFR-9). 서버의 nginx와 Next.js는 loopback 주소에만 붙는다.
- 서버에는 임의 코드를 실행하는 경로가 없다. 플레이그라운드는 전부 브라우저나 Compiler Explorer에서 돈다.
- 콘텐츠 폴더의 mdx는 빌드 때 코드로 실행된다(mdx는 JavaScript 표현식을 담을 수 있다). 콘텐츠 폴더에 쓸 수 있는 사람은 글쓴이뿐이고, 글쓴이는 운영자와 같은 사람이다. 다른 사람의 글을 받게 되면 mdx를 그대로 빌드하지 않도록 다시 설계한다.
