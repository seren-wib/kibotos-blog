## 3. 설치 절차

서비스마다 한 번 하는 일이다. 끝나면 상태 열에 날짜를 적는다. "누가" 열의 개발자는 개발자 계정이나 DNS 권한이 있어야 하는 일이다. 시크릿은 이름만 적는다. 표의 순서대로 하면 앞의 행이 뒤의 행이 쓰는 값을 만든다. 3.2와 3.3은 이어서 하고, 첫 배포는 3.3의 끝에 있다.

### 3.1 노트북 서버 기본

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | OS 설치, 원격 접속, 방화벽, 덮개와 충전 설정. 구축 기록은 레포 밖에 있다 | 서버 구축 작업 | 대부분 끝 (2026-11-28, SPMP 2.2) |

### 3.2 블로그 실행 환경 (기본 노드)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 서버 노출 스파이크(SDD 3.2)가 서버에 남긴 것을 지운다: 시험용 `cloudflared` 서비스, 스파이크 앱(`spikes/window-routes` 사본), 스파이크용 Node.js 22.22.1. 스파이크 때 바꾼 서버 설정은 서버 구축 기록(레포 밖)과 대조해 되돌린다. SDD 12.2의 24시간 cache 측정을 마치거나 하지 않기로 한 뒤에 한다 | 운영자, 개발자 확인 | 안 함 |
| 2 | Node.js 24 LTS(NodeSource), nginx, `cloudflared`, rclone을 깐다 | 운영자 | 안 함 |
| 3 | 배포 루트를 만들고 레포를 `repo/`에 clone한다 (SDD 2.3) | 운영자 | 안 함 |
| 4 | 환경 변수 파일을 만들고 권한을 600으로 둔다: `CONTENT_DIR`, `OG_CACHE_DIR`, `BACKUP_REMOTE`, `WARM_ORIGIN`(시험용 hostname). Cloudflare 값(`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`, `NEXT_PUBLIC_CF_BEACON_TOKEN`)은 3.3의 6, 7에서 받아 넣는다. 광고와 GA4 값은 3.9까지 비워 둔다 (SDD 10) | 운영자, 값은 개발자 | 안 함 |
| 5 | `deploy/`의 systemd 템플릿 unit과 nginx 설정을 넣는다. nginx와 Next.js는 loopback에만 붙이고 nginx access log를 끈다 (SDD 9). 부팅 때 `current`의 프로세스와 nginx가 뜨게 켠다. `cloudflared`는 3.3의 2에서 켠다 | 운영자 | 안 함 |
| 6 | 콘텐츠 폴더를 만든다: 옛 블로그의 글, 용어사전 jsonl, 이미지를 SDD 2.2의 구조로 옮기고 `category-tree.json`을 만든다. 옮기기 전후의 파일 수(2026-11-29에 잰 옛 레포는 KR 105편, EN 104편, 이미지 571개)를 비교해 적고, `check:content`가 통과해야 한다 | 글쓴이, Claude | 안 함 |

### 3.3 Cloudflare

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 스파이크(SDD 3.2 ~ 3.4)가 만든 Cloudflare 리소스를 지운다: Tunnel 2개, 시험용 subdomain의 DNS 레코드 3개, 그 hostname들에 건 Cache Rule과 Single Redirect, 스파이크 Worker와 그 route. SDD 12.2의 24시간 cache 측정이 끝난 뒤에 한다. 지운 뒤 zone의 DNS 레코드, 규칙, Worker 목록에 스파이크 것이 없는지 본다 | 개발자 승인, Claude | 안 함 |
| 2 | 운영용 Tunnel A를 locally managed로 만들고(`cloudflared tunnel create`), 자격 증명을 서버의 `cloudflared` 설정 폴더에 둔다. ingress는 `deploy/cloudflared.yml` 틀로 시험용 hostname 한 줄만 넣고, 시험용 hostname의 DNS 레코드를 Tunnel A로 만든다. `cloudflared`를 enable하고 띄운다 (SDD 12.1) | 개발자, 서버 쪽은 운영자 | 안 함 |
| 3 | 시험용 hostname의 응답에 `X-Robots-Tag: noindex`를 붙이는 Response Header Transform Rule을 건다. 링크하지 않아도 공개 DNS에 있어 검색에 걸릴 수 있다. 버린 것: Cloudflare Access로 막기 (방문자에게 `CF_Authorization` 쿠키가 붙어 STP 8.1의 5가 보는 "edge가 쿠키를 붙이지 않는다"를 그 hostname에서 볼 수 없고, 리허설 도구가 요청마다 인증을 붙여야 한다). 결정 기록은 SDD 12.1 (협의 결정) (2026-11-29 변경. 이전에는 "(Claude Opus 5.5 제안, 협의 전)"이었다. 개발자가 같은 날 동의했다) | 개발자 승인, Claude | 안 함 |
| 4 | SDD 4.9.3의 설정 중 Always Use HTTPS, Cache Rule, Single Redirect 2개, Browser Cache TTL, Web Analytics를 시험용 hostname에 건다. Tunnel ingress는 2, Transform Rule은 3, Worker route는 9, WAF 규칙과 대비 hostname의 Cache Rule은 3.8의 6에서 건다. 값은 `deploy/cloudflare.md`에 적는다 (2026-11-29 변경. 이전에는 "SDD 4.9.3의 설정을 시험용 hostname에 건다"였다) | 개발자 승인, Claude | 안 함 |
| 5 | zone의 기능 설정을 `deploy/cloudflare.md`의 목록과 대조한다. 꺼져 있어야 하는 것: Bot Fight Mode(`__cf_bm` 쿠키, NFR-13, SDD 12.2), Email Address Obfuscation(HTML에 script를 넣어 CSP에 걸린다, NFR-10), Rocket Loader(script를 바꿔 싣는다), Automatic HTTPS Rewrites(HTML을 고친다), 관리형 robots.txt와 AI 봇 차단(서버의 `robots.txt`와 다른 응답이 나간다). 켜야 할 것이 생기면 개발자가 정하고, 쿠키나 데이터가 생기면 수집하는 데이터 목록(SRS 6.4)과 방침에 먼저 적는다 | 개발자 | 안 함 |
| 6 | `CLOUDFLARE_API_TOKEN`을 그 zone의 cache 비우기 권한만으로 발급하고, zone ID와 함께 서버 환경 변수 파일에 넣는다 | 개발자, 넣는 것은 운영자 | 안 함 |
| 7 | Web Analytics 사이트를 등록하고 자동 주입을 끈다. 사이트 token을 `NEXT_PUBLIC_CF_BEACON_TOKEN`에 넣는다 | 개발자 | 안 함 |
| 8 | Worker 배포 token(Workers 편집 권한만)과 account ID를 개발 기기의 환경 변수에 둔다 | 개발자 | 안 함 |
| 9 | Worker를 올리고 `FALLBACK_KEY`를 `wrangler secret put`으로 넣는다. `FALLBACK_ORIGINS`는 3.8의 6까지 비워 둔다. route는 대시보드에서 시험용 hostname에 붙이고 한도를 넘었을 때 Fail open으로 둔다 (SDD 4.12.1) | 개발자 승인, Claude | 안 함 |
| 10 | 첫 `deploy`를 돌린다. cache 채우기는 `WARM_ORIGIN`(시험용 hostname)으로 간다 | 운영자 | 안 함 |
| 11 | 운영 hostname의 설정과 DNS는 2.5의 4 ~ 8 | 개발자 | 안 함 |

### 3.4 Google Drive 백업

콘텐츠 폴더 하나만 보낸다 (SDD 1.1, NFR-27). 방식은 SDD 4.9.7이다: systemd timer가 하루 한 번 `rclone sync`를 `--backup-dir`, `--max-delete 50`과 함께 돌리고, 콘텐츠 폴더 검사를 통과해야 돌며, 성공 시각을 배포 명령과 `deploy status`가 찍는다.

Drive에 보내려면 서버의 rclone이 개발자의 Google 계정으로 Drive API를 부를 권한(OAuth token)이 있어야 한다. 블로그에 로그인 기능이 생기는 것이 아니다. rclone이 Google에 자기를 밝힐 OAuth client는 개발자가 백업 전용 Google Cloud 프로젝트에 직접 등록하고, 범위는 `drive.file`이다 (SDD 12.1, 개발자 결정). 동의 화면을 Testing으로 두면 token이 7일 뒤 끊겨 백업이 조용히 멈추므로 Production으로 게시한다. (2026-11-29 변경. 이전에는 rclone 기본 client를 썼다)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 백업 전용 Google Cloud 프로젝트를 만든다(결제 계정 없음). OAuth 동의 화면을 사용자 유형 External로 만들고 범위 `drive.file`을 넣은 뒤 Production으로 게시한다. 게시할 때 앱 검증을 요구하지 않는지 화면에서 확인한다. 사용자 인증 정보에서 OAuth client ID(데스크톱 앱)를 발급받는다 | 개발자 | 안 함 |
| 1a | rclone을 Google 계정에 연결한다. 서버에는 브라우저가 없으므로 개발 기기에서 `rclone authorize "drive" <client ID> <client secret>`로 Google 로그인을 한 번 하고, 받은 token을 서버의 `rclone config`에 붙인다. 그 remote에 같은 client ID와 secret을 넣고 범위는 `drive.file`로 고른다 (2026-11-29 변경. 이전에는 client ID를 비워 rclone 기본 client를 썼다) | 개발자 (서버 구축 작업) | 안 함 |
| 2 | `BACKUP_REMOTE`를 환경 변수 파일에 넣고 `kibotos-backup.timer`를 enable한다 | 운영자 | 안 함 |
| 3 | 백업 서비스를 한 번 손으로 돌리고, `deploy status`에 마지막 백업 시각이 찍히는지 본다 | 운영자 | 안 함 |
| 4 | Drive의 `current/`를 빈 폴더로 한 번 되살려 파일 수가 콘텐츠 폴더와 같고 `check:content`가 통과하는지 본다 | 운영자 | 안 함 |

### 3.5 GitHub

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | `ci.yml`이 `main`에 들어간 뒤 브랜치 보호에 STP 7.2의 필수 검사 다섯을 건다 | 개발자 | 안 함 |

배포는 서버에서 사람이 하므로 CI에 둘 시크릿은 없다 (SDD 10). 댓글은 옛 레포의 Discussions를 그대로 쓰고 설정 값은 코드의 상수다. 옛 레포를 archive하지 않는다 (SPMP 8.1).

### 3.6 Vercel (옛 블로그)

2.5의 3과 13이 전부다. 전환 뒤 14일 동안은 `kibotos.dev` 도메인을 옛 프로젝트에서 떼지 않는다 (2.2). Vercel의 옛 배포 삭제와 요금제 정리는 범위 밖이다 (SPMP 2.2).

### 3.7 Search Console

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 속성 `sc-domain:kibotos.dev`를 확인한다 | 개발자 | 속성 있음 (2026-11-29 확인) |
| 2 | 전환 전에 404 목록과 리디렉션 목록을 내려받는다 (STP 8.1의 10) | 개발자 | 안 함 |
| 3 | 전환 뒤 사이트맵을 낸다 (2.5의 11) | 개발자 | 안 함 |

### 3.8 추가 노드 (Google Cloud VM, 구현 순서 6)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | Google Cloud 프로젝트와 VM을 만든다. OS는 Ubuntu다. 노드 스파이크(SDD 3.4)의 VM을 쓴다면 그 스파이크가 띄운 `cloudflared`와 시험 서버를 먼저 지운다 | 개발자 | 프로젝트와 시험용 VM 1대를 만들었다 (2026-11-29, SDD 3.4). 스파이크 프로세스가 아직 떠 있다 |
| 2 | 월 10달러 예산 알림을 건다 (SPMP 5.2, 8.1). 무료 체험 크레딧이 낸 금액은 비용 확인에서 0원으로 친다 (SPMP 8.1) | 개발자 | 안 함 |
| 3 | 들어오는 포트를 열지 않고 원격 접속을 연다. 그 경로는 블로그의 Tunnel과 별개여야 한다. 블로그 `cloudflared`를 내려도 닿아야 노드를 뺄 수 있다. 기본 노드에서 이 노드로 가는 SSH 키를 만든다 | 서버 구축 작업 | 안 함 |
| 4 | swap 2 GB를 만든다. Node.js 24, nginx, `cloudflared`를 깔고 배포 루트, 환경 변수 파일, systemd unit을 기본 노드와 같게 둔다. 레포 clone, 콘텐츠 원본, Cloudflare API token은 두지 않는다 (SDD 9.4). 환경 변수 파일에는 프로세스가 실행에 쓰는 값만 넣는다 | 운영자 | 안 함 |
| 5 | 이 노드의 Tunnel B를 locally managed로 만들고 자격 증명을 넣는다. ingress에는 대비 hostname 한 줄만 둔다. 대비 hostname의 DNS 레코드를 Tunnel B로 만든다. `cloudflared`는 enable하지 않는다. 켜는 것은 `deploy node add`의 5단계다 (SDD 4.9.6) | 개발자, 서버 쪽은 운영자 | 안 함 |
| 6 | Cloudflare에 두 가지를 건다: 대비 hostname으로 온 요청 중 `X-Kibotos-Fallback` 헤더가 `FALLBACK_KEY`와 다른 것을 막는 WAF 사용자 정의 규칙, Cache Rule의 hostname 조건에 대비 hostname 더하기. Worker의 `FALLBACK_ORIGINS`에 대비 hostname을 넣는다 | 개발자 승인, Claude | 안 함 |
| 7 | 노드 스파이크(SDD 3.4)를 노드마다 Tunnel을 두는 구조로 다시 돌린다 (SDD 12.2). 창 route 스파이크(SDD 3.1)의 검사를 두 노드의 Linux와 Node.js 24에서 다시 돌려 5절에 적는다 | Claude, 개발자 승인 | 안 함 |
| 8 | `deploy node add <이름>` | 운영자 | 안 함 |

### 3.9 AdSense와 GA4 (구현 순서 5)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | AdSense 사이트 승인을 신청한다. 전환을 기다리지 않고 지금 한다 (SPMP 8.1, 개발자 결정). 심사는 신청할 때 `kibotos.dev`에 있는 옛 블로그를 본다 | 개발자 | 신청 전. 지금 신청하기로 했다 (2026-11-29) |
| 2 | 승인된 계정의 게시자 ID가 옛 블로그의 `ads.txt`와 같은지 보고, 그 값을 `NEXT_PUBLIC_ADSENSE_CLIENT`로 쓴다. 전환 뒤 새 블로그의 `/ads.txt`가 같은 ID를 내는지 본다 | 개발자, Claude | 안 함 |
| 3 | 광고 단위를 새 블로그에 넣기 전에, 닫고 최소화하고 가려질 수 있는 창 안의 광고가 AdSense 배치 정책에 걸리지 않는지 정책 문서와 대조한다 (SDD 12.2) | Claude, 개발자 확인 | 안 함 |
| 4 | 광고 단위를 만든다. 자동 광고를 끈다 (FR-190). 제한된 광고 설정이 있으면 끈다 (SRS 7.1, STP 8.3의 23) | 개발자 | 안 함 |
| 5 | GA4 속성을 만든다: 자동 측정 전부 켬, Google signals 끔, Google Ads 연결 없음 (FR-267), browser history 변화로 화면 조회 세기 켬 (FR-264), 자료 보유 기간 14개월 (SRS 7.1). 확인은 STP 8.3의 25 | 개발자 | 안 함 |
| 6 | `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT_END`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`를 환경 변수 파일에 넣고 `deploy` | 운영자, 값은 개발자 | 안 함 |
| 7 | STP 8.3을 돈다 | Claude, 개발자 | 안 함 |

### 3.10 사이트 설정 값

개인정보처리방침의 연락처 이메일은 구현 때 사이트 설정에 넣는다. 값은 이 문서에 적지 않는다 (SRS 7.1).
