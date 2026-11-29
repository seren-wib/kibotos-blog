## 1. 아키텍처

![시스템 아키텍처: 방문자의 요청이 Cloudflare edge와 점검 화면 Worker를 거쳐 Tunnel로 노트북 서버의 cloudflared, nginx, Next.js에 닿고, 서버의 cloudflared가 끊기면 같은 Tunnel에 붙은 Google Cloud VM이 넘겨받으며, 운영자의 배포 명령이 콘텐츠 폴더를 읽어 새 빌드를 만들고 VM에 같은 release를 보낸 뒤 nginx를 전환하고 Cloudflare cache를 비운다](../../images/system-architecture.drawio.svg)

(2026-11-29 변경. 이전에는 위 그림에 같은 날 더한 점검 화면 Worker와 Google Cloud 노드가 아직 없고 그림은 따로 고친다고 적었다) 위 그림은 둘을 담는다. Google Cloud VM은 장애 대비 노드이고, 점선은 평소 요청이 지나지 않는 길이다. (2026-11-29 추가) 그림은 노드마다 Tunnel을 두기 전의 구조(추가 노드가 같은 Tunnel에 붙는다)를 그린다. 지금 구조는 1.2의 7, 8과 4.9.6이 기준이다. 그림은 따로 고친다.

### 1.1 배포 단위

| 단위 | 어디서 도는가 | 하는 일 | 관련 요구사항 |
| --- | --- | --- | --- |
| Cloudflare edge | Cloudflare (무료 플랜) | DNS, TLS 종료, HTTP를 HTTPS로 올리기, 응답 cache, `/`의 언어별 redirect | NFR-5, NFR-8, NFR-26, FR-129, FR-172 |
| Cloudflare Tunnel | Cloudflare와 서버 사이 | 서버의 `cloudflared`가 Cloudflare로 먼저 연결을 열고, 요청이 그 연결을 타고 들어온다. 공유기에 들어오는 포트가 없다 | NFR-9 |
| nginx | 노트북 서버, loopback 주소 | `cloudflared`가 넘긴 요청을 지금 활성인 Next.js 프로세스로 보낸다. 배포 때 활성 포트를 바꾼다 | NFR-7 |
| Next.js 프로세스 | 노트북 서버, loopback 주소 | `next start`로 뜬 Node.js 프로세스. 빌드 때 만든 HTML과 정적 파일을 준다. 요청을 받아 계산하는 것은 `/`의 redirect와 옛 주소 redirect뿐이다 | FR-117 ~ FR-134, NFR-13 |
| 배포 명령 | 노트북 서버 | 콘텐츠 검사, 빌드, 프로세스 전환, cache 비우기를 한 번에 한다 | FR-141, NFR-6 |
| Cloudflare Web Analytics | Cloudflare | 브라우저가 보낸 beacon을 받아 조회 수와 유입 경로를 집계한다 | FR-175, NFR-30 |
| rclone | 노트북 서버 | 콘텐츠 폴더(`CONTENT_DIR`) 하나를 Google Drive로 보낸다. release 디렉터리, 레포 clone, `node_modules`는 보내지 않는다. 보내는 방식(삭제까지 따라가는 `sync`인지, 지운 파일을 따로 두는 방식인지), 주기, 마지막 성공을 확인하는 방법은 서버 구축 작업이 정한다 (12.2) | NFR-27 |
| 점검 화면 Worker (2026-11-29 추가) | Cloudflare (Workers 무료 플랜) | `kibotos.dev/*` 요청을 원래 경로로 넘기고, 서버에 닿지 못한 응답만 503 점검 화면으로 바꾼다 (4.12) | FR-232 ~ FR-237, FR-248, NFR-33 |
| 추가 노드 (2026-11-29 추가) | Google Cloud VM. 평소에는 없다 | 기본 노드의 `cloudflared`가 끊겼을 때 요청을 넘겨받도록 같은 release의 Next.js 프로세스, nginx, `cloudflared`를 하나 더 돌린다. 부하는 나누지 않는다 (4.9.6) (2026-11-29 변경. 이전에는 "노트북 서버의 자원이 모자랄 때"라고 적었다) | FR-238 ~ FR-241, NFR-36 ~ NFR-38 |

DB는 없다. 서버가 받는 쓰기 요청도 없다.

### 1.2 요청 흐름

1. 방문자, 크롤러, RSS 리더가 `https://kibotos.dev/...`를 요청한다. DNS와 TLS는 Cloudflare edge가 맡는다.
2. edge에 그 주소의 cache가 있으면 edge가 바로 답한다. 서버가 꺼져 있어도 이 경로는 동작한다 (NFR-5).
3. cache가 없으면 요청이 Tunnel을 타고 서버의 `cloudflared`로 온다. `cloudflared`는 loopback의 nginx로, nginx는 활성 Next.js 프로세스로 넘긴다.
4. Next.js는 빌드 때 만들어 둔 HTML이나 정적 파일을 준다. 글, 카테고리, 홈의 HTML은 빌드 때 전부 만들어지고 본문이 들어 있다 (FR-119, FR-120).
5. 브라우저에서 셸(상단바, 바탕화면 아이콘, 작업 표시줄, 바탕 장면)이 뜬 뒤로는 창을 열 때 문서를 다시 받지 않는다. 글과 카테고리 창은 Next.js의 client-side navigation으로 그 주소의 RSC payload만 받고, 나머지 창은 서버 요청 없이 열리거나 정적 데이터 파일을 받는다 (FR-32, FR-151).
6. `/`는 edge의 redirect 규칙이 `Accept-Language`를 보고 `/kr/`이나 `/en/`으로 307을 준다. 서버까지 오지 않는다 (FR-129, FR-172). 서버의 `proxy.ts`가 같은 규칙을 한 벌 더 갖고 있어 edge 규칙이 없는 환경(로컬, CI)에서도 같은 응답이 나온다.

7. (2026-11-29 추가) 2 ~ 3단계 앞에 점검 화면 Worker가 있다. Worker는 요청을 그대로 넘기고, 돌아온 응답이 서버에 닿지 못했다는 뜻(Tunnel 끊김, 프로세스 없음)이면 503 점검 화면을 준다 (4.12). (2026-11-29 추가) 추가 노드가 붙어 있으면 점검 화면을 주기 전에 같은 요청을 추가 노드의 대비 hostname으로 한 번 더 보낸다 (4.12.2).
8. (2026-11-29 추가) 3단계의 Tunnel 요청은 늘 노트북 서버의 Tunnel로 간다. 추가 노드에는 7의 대비 경로로만 간다 (4.9.6). 어느 노드든 같은 release를 내므로 응답이 같다 (DR-16). (2026-11-29 변경. 이전에는 "추가 노드가 붙어 있으면 3단계의 Tunnel 요청은 노트북 서버나 추가 노드 중 한 곳의 `cloudflared`로 간다"였다. 노드마다 Tunnel을 두게 바꿨다)

브라우저가 서버를 거치지 않고 직접 부르는 외부 서비스는 giscus(댓글), Compiler Explorer(플레이그라운드의 C, C++), Cloudflare Web Analytics(beacon) 셋이고, 개인정보 동의를 수락한 방문자의 브라우저는 Google Analytics 4를, 그 방문자의 글 창은 Google AdSense를 부른다. 둘 다 설정 값이 있는 빌드에서만이다 (2026-11-29 변경. AdSense와 GA4를 더했다).

### 1.3 데이터가 있는 곳

| 데이터 | 위치 | 누가 쓰는가 | 누가 읽는가 |
| --- | --- | --- | --- |
| 글 mdx, 용어사전 jsonl, 이미지, 카테고리 트리 | 서버의 콘텐츠 폴더 (레포 밖) | 글쓴이 | 빌드 |
| 테스트용 콘텐츠 | 레포 `tests/fixtures/content/` | Claude | 테스트, CI 빌드 (NFR-25) |
| 빌드 결과 (HTML, RSC payload, JS, CSS) | 서버의 release 디렉터리 `.next/` | 빌드 | Next.js 프로세스 |
| 정적 데이터 파일 (글 목록, 용어사전 글자 파일, 검색 색인, 피드, 사이트맵) | 서버의 release 디렉터리 `public/` | 빌드 | 브라우저, RSS 리더, 크롤러 |
| 응답 cache | Cloudflare edge | edge | edge |
| 댓글 | GitHub Discussions (옛 레포) | 방문자 (giscus) | 방문자 (giscus) |
| 화면 설정과 화면 상태 | 방문자 브라우저의 localStorage, sessionStorage | 브라우저 | 브라우저 (DR-12) |
| 조회 집계 | Cloudflare Web Analytics | beacon | 운영자 |
| 콘텐츠 백업 | Google Drive | rclone | 운영자 (복구 때) |
| 공지 mdx (2026-11-29 추가) | 서버의 콘텐츠 폴더 `notices/` | 운영자 | 빌드 |
| 공유 카드 이미지 (2026-11-29 추가) | 서버의 release 디렉터리 `public/og/`, cache 폴더 | 빌드 | 메신저와 SNS의 링크 미리보기 |
| 노드 목록 (2026-11-29 추가) | 노트북 서버의 배포 루트 | 배포 명령 | 배포 명령 |

### 1.4 바깥에서 보이는 것

- 인터넷에서 보이는 것은 Cloudflare edge의 주소뿐이다. 서버의 nginx와 Next.js는 loopback 주소에만 붙고, 서버 방화벽은 들어오는 연결을 원격 접속 경로 말고는 막는다.
- 운영자는 원격 접속으로 서버에 들어가 배포 명령을 돌린다. 배포 명령은 Cloudflare API로 cache를 비운다.
- 옛 블로그는 archive.kibotos.dev에서 따로 돌고, 이 시스템과는 `/<locale>/projects/` redirect(FR-131)와 giscus Discussions(FR-72)로만 이어진다.
