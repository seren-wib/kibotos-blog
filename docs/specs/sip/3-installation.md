## 3. 설치 절차

서비스마다 한 번 하는 일이다. 끝나면 상태 열에 날짜를 적는다. "누가" 열의 개발자는 개발자 계정이나 DNS 권한이 있어야 하는 일이다. 시크릿은 이름만 적는다. 표의 순서대로 하면 앞의 행이 뒤의 행이 쓰는 값을 만든다. 3.1이 끝난 뒤 3.2와 3.3을 이어서 하고, 첫 빌드와 첫 rollout은 3.3의 끝에 있다. seren-infra 레포에 넣는 값은 그 레포에 PR로 넣고, 2.6처럼 SDD 10절 표와 같아야 한다. (2026-11-30 변경. 이전에는 "3.2와 3.3은 이어서 하고, 첫 배포는 3.3의 끝에 있다"였다)

### 3.1 seren-infra 쪽 준비

(2026-11-30 변경. 이전 제목은 "노트북 서버 기본"이었고, OS 설치, 원격 접속, 방화벽, 덮개와 충전 설정을 적었다. 노트북은 seren-infra cluster의 노드가 되어 그 설치는 seren-infra SIP로 옮겼다)

블로그 설치를 시작하기 전에 seren-infra SIP에서 끝나 있어야 하는 것이다. 블로그는 끝났는지만 본다.

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | seren-infra SIP의 cluster 설치가 끝났다: 노드, Gateway, Tunnel, Argo CD와 Image Updater, 운영 접근 경로. 서버 노출 스파이크(SDD 3.2)가 노트북에 남긴 것(시험용 `cloudflared` 서비스, 스파이크 앱, 스파이크용 Node.js)을 지우는 것도 그 SIP의 첫 단계다 (2026-11-30 옮김. 이전에는 3.2의 1이었다) | seren-infra 작업, 개발자 확인 | 안 함 |
| 2 | 콘텐츠 노드에 label `content=kibotos-blog`가 붙어 있고, PersistentVolume `kibotos-blog-content`(`ReadOnlyMany`)가 그 노드의 콘텐츠 폴더를 가리킨다 (SDD 10.2, FR-282) | seren-infra 작업, 개발자 확인 | 안 함 |
| 3 | namespace `kibotos-blog`의 Pod Security는 `restricted`로 둔다. 빌드 Job은 namespace `kibotos-blog-build`에서 돌고, `image` container만 seccomp `Unconfined`와 AppArmor `Localhost` `rootlesskit`을 쓴다. AppArmor `Unconfined`는 허용하지 않는다. `push` container에는 그 예외가 없다 (SDD 9.4, 12.1). (2026-11-30 정정. 이전에는 블로그 namespace가 `image` container의 seccomp, AppArmor `Unconfined`를 허용하는지 보고, 허용되지 않으면 12.2로 돌아간다고 적었다. seren-infra PR #66 뒤 인프라 Lead가 확인했다. cluster에 적용하는 것은 이 행이 아니다) | seren-infra 작업, 개발자 확인 | 안 함 |

### 3.2 블로그 workload

(2026-11-30 변경. 이전 제목은 "블로그 실행 환경 (기본 노드)"였고, Node.js 24, nginx, `cloudflared`, rclone 설치, 배포 루트와 레포 clone, 권한 600의 환경 변수 파일, systemd unit과 nginx 설정, 콘텐츠 폴더 만들기의 여섯 행이었다. 프로세스와 설정은 image와 seren-infra의 manifest로 바뀌었고, 콘텐츠 폴더 행은 2로 남겼다)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | GHCR push token을 범위 `write:packages`만으로 발급하고, seren-infra 레포에 SOPS Secret `ghcr-push`(type `kubernetes.io/dockerconfigjson`)로 넣는다 (SDD 10.1, NFR-42) | 개발자, 넣는 것은 Claude | 안 함 |
| 2 | 콘텐츠 폴더를 만든다: 옛 블로그의 글, 용어사전 jsonl, 이미지를 SDD 2.2의 구조로 콘텐츠 노드의 폴더에 옮기고 `category-tree.json`을 만든다. 옮기기 전후의 파일 수(2026-11-29에 잰 옛 레포는 KR 105편, EN 104편, 이미지 571개)를 비교해 적고, `check:content`가 통과해야 한다 (2026-11-30 변경. 이전에는 서버의 콘텐츠 폴더였다. 순서는 이전 3.2의 6) | 글쓴이, Claude | 안 함 |
| 3 | seren-infra 레포 `projects/kibotos-blog/`에 `values.yaml`과 `manifests/`를 넣는다. 값은 SDD 4.9.8의 Deployment와 PDB, 4.9.2의 CronJob 둘(`blog-build`는 `suspend: true`), 4.9.9의 cache 비우기 Job, 10.2의 contract 값이다. hostname 파일에는 `kibotos.dev`와 시험용 hostname을 둔다. ConfigMap `blog-build-env`의 광고와 GA4 값은 3.9까지 비워 두고, `blog-purge-env`의 `WARM_ORIGIN`은 시험용 hostname이다. Cloudflare 값은 3.3의 6, 7에서 받아 넣는다 (2026-11-30 변경. 이전에는 서버의 환경 변수 파일과 systemd unit이었다) | Claude, 개발자 승인 | 안 함 |
| 4 | `scripts/check-contract.ts`로 3의 manifest와 SDD 10절 표를 대조해 빠진 것과 남는 것이 0개다 (FR-281) | Claude | 안 함 |

### 3.3 Cloudflare

(2026-11-30 변경. Tunnel, Worker 배포, zone 설정은 seren-infra 몫이 되어 2, 8 행을 옮겼고 5, 9 행을 다시 썼다. 행 번호는 다른 문서가 부르므로 그대로 둔다)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 스파이크(SDD 3.2 ~ 3.4)가 시험용 subdomain에 건 Cache Rule과 Single Redirect를 지운다. 스파이크가 만든 Tunnel, DNS 레코드, 스파이크 Worker와 그 route를 지우는 것은 계정 작업이라 seren-infra SIP를 따른다. SDD 12.2의 24시간 cache 측정이 끝나거나 하지 않기로 한 뒤에 한다. 지운 뒤 zone의 규칙 목록에 스파이크 것이 없는지 본다 (2026-11-30 변경. 이전에는 Tunnel 2개, DNS 레코드 3개, 스파이크 Worker까지 이 행에서 지웠다) | 개발자 승인, Claude | 안 함 |
| 2 | (2026-11-30 옮김) 운영 Tunnel을 만들고 시험용 hostname을 붙이는 것은 seren-infra SIP를 따른다. 블로그는 3.2의 3에서 hostname 파일에 시험용 hostname을 둔다. 이전에는 locally managed Tunnel A를 만들고 자격 증명을 서버에 두고 `deploy/cloudflared.yml` 틀로 ingress를 넣었다 | seren-infra 작업 | 안 함 |
| 3 | 시험용 hostname의 응답에 `X-Robots-Tag: noindex`를 붙이는 Response Header Transform Rule을 건다. 링크하지 않아도 공개 DNS에 있어 검색에 걸릴 수 있다. 버린 것: Cloudflare Access로 막기 (방문자에게 `CF_Authorization` 쿠키가 붙어 STP 8.1이 보는 "edge가 쿠키를 붙이지 않는다"를 그 hostname에서 볼 수 없고, 리허설 도구가 요청마다 인증을 붙여야 한다). 결정 기록은 SDD 12.1 (협의 결정) (2026-11-29 변경. 이전에는 "(Claude Opus 5.5 제안, 협의 전)"이었다. 개발자가 같은 날 동의했다) | 개발자 승인, Claude | 안 함 |
| 4 | `deploy/cloudflare.yaml`의 Cache Rule, Single Redirect 2개, Web Analytics를 시험용 hostname에 건다. Cache Rule은 hostname 조건만 시험용 hostname으로 바꾼 같은 규칙이다(SDD 4.9.3의 시험용 hostname 행. 2026-11-30 변경. 이전에는 "SDD 4.9.3의 조건은 `kibotos.dev`"였다). 건 뒤 `scripts/check-edge.ts`로 대조해 hostname 조건 말고 다른 것이 0개다 (FR-287). Transform Rule은 3에서 건다 (2026-11-29 변경. 이전에는 "SDD 4.9.3의 설정을 시험용 hostname에 건다"였다) (2026-11-30 변경. 이전에는 Always Use HTTPS와 Browser Cache TTL도 이 행에서 걸었고, Worker route는 9, WAF 규칙과 대비 hostname의 Cache Rule은 3.8의 6에서 걸었으며, 값 파일은 `deploy/cloudflare.md`였다. zone 설정 둘은 5로, Worker route는 seren-infra로 갔고, WAF 규칙은 대비 hostname과 함께 없어졌다) | 개발자 승인, Claude | 안 함 |
| 5 | zone 설정이 블로그의 필수 값과 같은지 Cloudflare API로 대조한다: Always Use HTTPS 켬, Browser Cache TTL Respect Existing Headers, Bot Fight Mode 끔(`__cf_bm` 쿠키, NFR-13), Email Address Obfuscation 끔(HTML에 script를 넣어 CSP에 걸린다, NFR-10). 다른 것이 0개여야 한다 (NFR-43, SDD 4.9.3). 응답 본문을 고치는 기능 셋도 같이 대조한다: Rocket Loader 끔, Automatic HTTPS Rewrites 끔, 관리형 robots.txt 끔. 다른 것이 0개여야 한다 (NFR-45). 값을 바꾸는 것은 seren-infra 몫이다. 이전 목록에 있던 AI 봇 차단은 필수 값에 들지 않았다. 대조할 때 함께 보고, 켜져 있으면 개발자에게 알린다 (2026-11-30 같은 날 변경. 이전에는 Rocket Loader, Automatic HTTPS Rewrites, 관리형 robots.txt도 "필수 값에 들지 않았다. 함께 보고 알린다"였다. NFR-45로 필수 값이 됐다). 켜야 할 것이 생기면 개발자가 정하고, 쿠키나 데이터가 생기면 수집하는 데이터 목록(SRS 6.4)과 방침에 먼저 적는다 (2026-11-30 변경. 이전에는 zone의 기능 설정을 `deploy/cloudflare.md`의 목록과 대조하고 블로그가 직접 껐다) | 개발자 | 안 함 |
| 6 | `CLOUDFLARE_API_TOKEN`을 그 zone의 cache 비우기 권한만으로 발급해 seren-infra 레포에 SOPS Secret `cloudflare-purge`(key `token`)로 넣고, zone ID를 ConfigMap `blog-purge-env`의 `CLOUDFLARE_ZONE_ID`에 넣는다 (SDD 10.1) (2026-11-30 변경. 이전에는 서버 환경 변수 파일에 넣었다) | 개발자, 넣는 것은 Claude | 안 함 |
| 7 | Web Analytics 사이트를 등록하고 자동 주입을 끈다. 사이트 token을 ConfigMap `blog-build-env`의 `NEXT_PUBLIC_CF_BEACON_TOKEN`에 넣는다 (2026-11-30 변경. 이전에는 환경 변수 파일) | 개발자 | 안 함 |
| 8 | (2026-11-30 옮김) Worker 배포 token과 account ID는 seren-infra 점검 Worker의 것이다. 이전에는 개발 기기의 환경 변수에 뒀다 | seren-infra 작업 | 안 함 |
| 9 | 점검 판정 설정을 2.4의 순서로 seren-infra 레포에 넣는다. 시험용 hostname에 Worker route를 붙이는 것은 seren-infra 작업이다 (SDD 4.12.1) (2026-11-30 변경. 이전에는 블로그의 Worker를 올리고 `FALLBACK_KEY`를 `wrangler secret put`으로 넣고 route를 대시보드에서 붙였다) | Claude, 개발자 승인 | 안 함 |
| 10 | 첫 빌드와 첫 rollout을 한다. 개발 기기에서 `deploy/build.sh`를 돌린다. 직전 image가 없어 옛 chunk는 비운 채로 빌드한다 (SDD 4.9.2의 5단계). 첫 push로 GHCR에 블로그 image package가 생기면 바로 public으로 바꾼다 (SDD 10.2, 12.1). 그 전에는 블로그 Pod가 image를 받지 못해 `ImagePullBackOff`로 기다린다. Argo CD의 블로그 Application이 `Healthy`가 되고 PostSync가 `WARM_ORIGIN`(시험용 hostname)으로 cache를 채우면 4.1을 돈다 (2026-11-30 변경. 이전에는 서버에서 첫 `deploy`를 돌렸다) | 운영자, package 공개는 개발자 | 안 함 |
| 11 | 운영 hostname의 설정과 DNS는 2.5의 4 ~ 8 | 개발자 | 안 함 |

### 3.4 Google Drive 백업

(2026-11-30 옮김. 이전에는 백업 전용 Google Cloud 프로젝트와 `drive.file` OAuth client 등록, 개발 기기에서 `rclone authorize`로 받은 token을 서버에 붙이기, `BACKUP_REMOTE`와 `kibotos-backup.timer`, 한 번 손으로 돌리기, 빈 폴더로 되살리기의 다섯 행이었다. 실행, rclone 설정 Secret, OAuth client, 멈춘 백업 alert는 seren-infra 콘텐츠 백업으로 옮겼다 (SDD 4.9.7))

백업 설치는 seren-infra SIP를 따른다. 블로그 몫은 대상 폴더(contract `backup.path`)와 동기화 전 검사 규칙(FR-284)이다 (SDD 10.2). 콘텐츠 폴더의 유일한 사본이므로 전환 전에 아래를 본다.

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | seren-infra의 콘텐츠 백업이 콘텐츠 폴더 전체를 대상으로 한 번 성공했고, monitoring의 마지막 백업 성공 시각이 24시간 이내다 (NFR-27) | 개발자 확인 | 안 함 |
| 2 | Drive의 사본을 빈 폴더로 한 번 되살려 파일 수가 콘텐츠 폴더와 같고 `check:content`가 통과한다. 되살리는 절차는 seren-infra SIP를 따른다 | 운영자 | 안 함 |

### 3.5 GitHub

(2026-11-30 변경. 이전에는 브랜치 보호 한 행과 "배포는 서버에서 사람이 하므로 CI에 둘 시크릿은 없다"였다. GHCR 행을 더했다)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | `ci.yml`이 `main`에 들어간 뒤 브랜치 보호에 STP 7의 필수 검사를 건다 (NFR-24) | 개발자 | 안 함 |
| 2 | 블로그 image package가 public이고, 로그인하지 않은 `docker pull`이 된다 (3.3의 10, SDD 10.2) | 개발자 | 안 함 |

CI에는 여전히 시크릿이 없다. CI는 `Dockerfile`을 push 없이 빌드하고, image를 올리는 것은 cluster 안의 빌드 Job뿐이다 (SDD 10.3). 블로그 레포는 public이라 빌드 Job이 token 없이 받는다. 댓글은 옛 레포의 Discussions를 그대로 쓰고 설정 값은 코드의 상수다. 옛 레포를 archive하지 않는다 (SPMP 8.1).

### 3.6 Vercel (옛 블로그)

2.5의 3과 13이 전부다. 전환 뒤 14일 동안은 `kibotos.dev` 도메인을 옛 프로젝트에서 떼지 않는다 (2.2). Vercel의 옛 배포 삭제와 요금제 정리는 범위 밖이다 (SPMP 2.2).

### 3.7 Search Console

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | 속성 `sc-domain:kibotos.dev`를 확인한다 | 개발자 | 속성 있음 (2026-11-29 확인) |
| 2 | 전환 전에 404 목록과 리디렉션 목록을 내려받는다 (2.5의 2, STP 8.1의 옛 주소 행) | 개발자 | 안 함 |
| 3 | 전환 뒤 사이트맵을 낸다 (2.5의 11) | 개발자 | 안 함 |

### 3.8 추가 노드

(삭제, 2026-11-30, 장애 대비 노드가 없어졌다) 이전에는 Google Cloud VM 만들기, 예산 알림, 원격 접속, swap과 런타임 설치, Tunnel B, WAF 규칙, 노드 스파이크 다시 돌리기, `deploy node add`의 여덟 행이었다. 시험용 VM과 Google Cloud 프로젝트는 2026-11-29에 지웠다 (SDD 12.2). cluster 노드를 더하는 것은 seren-infra SIP를 따른다.

### 3.9 AdSense와 GA4 (구현 순서 5)

| 순서 | 하는 일 | 누가 | 상태 |
| --- | --- | --- | --- |
| 1 | AdSense 사이트 승인을 신청한다. 전환을 기다리지 않고 지금 한다 (SPMP 8.1, 개발자 결정). 심사는 신청할 때 `kibotos.dev`에 있는 옛 블로그를 본다 | 개발자 | 신청 전. 지금 신청하기로 했다 (2026-11-29) |
| 2 | 승인된 계정의 게시자 ID가 옛 블로그의 `ads.txt`와 같은지 보고, 그 값을 `NEXT_PUBLIC_ADSENSE_CLIENT`로 쓴다. 전환 뒤 새 블로그의 `/ads.txt`가 같은 ID를 내는지 본다 | 개발자, Claude | 안 함 |
| 3 | 광고 단위를 새 블로그에 넣기 전에, 닫고 최소화하고 가려질 수 있는 창 안의 광고가 AdSense 배치 정책에 걸리지 않는지 정책 문서와 대조한다 (SDD 12.2) | Claude, 개발자 확인 | 안 함 |
| 4 | 광고 단위를 만든다. 자동 광고를 끈다 (FR-190). 제한된 광고 설정이 있으면 끈다 (SRS 7.1, STP 8.3) | 개발자 | 안 함 |
| 5 | GA4 속성을 만든다: 자동 측정 전부 켬, Google signals 끔, Google Ads 연결 없음 (FR-267), browser history 변화로 화면 조회 세기 켬 (FR-264), 자료 보유 기간 14개월 (SRS 7.1). 확인은 STP 8.3의 GA4 행 | 개발자 | 안 함 |
| 6 | `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT_END`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`를 seren-infra 레포의 ConfigMap `blog-build-env`에 넣고(2.6), `deploy/build.sh`로 다시 빌드한다. 빌드 때 박히는 값이라 sync만으로는 바뀌지 않는다 (2026-11-30 변경. 이전에는 환경 변수 파일에 넣고 `deploy`) | Claude, 값은 개발자 | 안 함 |
| 7 | STP 8.3을 돈다 | Claude, 개발자 | 안 함 |

### 3.10 사이트 설정 값

개인정보처리방침의 연락처 이메일은 구현 때 사이트 설정에 넣는다. 값은 이 문서에 적지 않는다 (SRS 7.1).
