## 1. 아키텍처

![시스템 아키텍처: 방문자의 요청이 Cloudflare edge(Cache Rule, / 언어 redirect)와 seren-infra 공용 점검 Worker를 지나 Tunnel로 seren-infra cluster에 들어오고, cloudflared와 Gateway를 거쳐 블로그 Service와 블로그 Pod 두 개에 닿는다. 운영자 명령이나 main의 새 커밋이 콘텐츠 노드에 고정된 빌드 Job을 띄우고, Job은 콘텐츠 폴더를 읽기 전용으로 읽어 image를 만들어 GHCR에 올리며, Argo CD가 새 tag로 rollout한 뒤 cache 비우기 Job이 Cloudflare cache를 비운다. 콘텐츠 폴더는 seren-infra의 rclone CronJob이 Google Drive로 백업한다](../../images/system-architecture.drawio.svg)

(2026-11-30 변경. 이전에는 노트북 서버의 cloudflared, nginx, Next.js와 같은 Tunnel에 붙은 Google Cloud VM(장애 대비 노드)을 그렸고, 그림이 노드마다 Tunnel을 두기 전의 구조라 따로 고친다고 적었다) 블로그는 seren-infra(별도 public 레포, Kubernetes cluster와 공용 구성 요소)가 운영하는 cluster 위의 workload 하나다. 그림의 "seren-infra" 묶음 안(Tunnel, `cloudflared`, Gateway, Argo CD, 백업 CronJob, 점검 Worker)은 그 레포의 SDD가 설계하고, 이 문서는 블로그가 그 구성 요소에 주는 값(workload contract)과 블로그 몫(image, 빌드 Job, Pod, edge 규칙)만 정한다. 점선은 평소 요청이 지나지 않는 길이다.

### 1.1 배포 단위

| 단위 | 어디서 도는가 | 하는 일 | 관련 요구사항 |
| --- | --- | --- | --- |
| Cloudflare edge | Cloudflare (무료 플랜) | 응답 cache, `/`의 언어별 redirect, 방문 분석. 블로그 몫은 Cache Rule, Single Redirect 두 개, 시험용 hostname의 noindex 규칙, Web Analytics다. DNS, TLS, Always Use HTTPS 같은 zone 설정은 seren-infra의 zone 기본값을 따르고, 블로그가 꼭 필요한 값은 contract의 필수 값 목록에 적는다 (4.9.3) (2026-11-30 변경. 이전에는 DNS, TLS, HTTPS 올리기까지 이 행이 전부 맡았다) | NFR-5, NFR-8, NFR-26, NFR-43, FR-129, FR-172, FR-287 |
| 점검 화면 (2026-11-29 추가. 2026-11-30 변경. 이전에는 블로그 레포의 점검 화면 Worker였다) | seren-infra 공용 점검 Worker (Cloudflare Workers) | 블로그 hostname의 요청을 원래 경로로 넘기고, origin에 닿지 못한 응답만 503 점검 화면으로 바꾼다. 화면은 seren-infra가 갖고, 블로그는 판정에 쓰는 locale prefix 목록과 페이지 경로 규칙을 그 Worker의 설정 형식으로 낸다 (4.12) | FR-237, FR-248, FR-285, FR-286 |
| 블로그 Deployment (2026-11-30 변경. 이전에는 노트북 서버 loopback의 Next.js 프로세스 둘(blue, green)과 그 앞의 nginx였다) | seren-infra cluster의 블로그 namespace, worker node 아무 곳 | 블로그 image로 뜬 Pod 2개 이상. container 안에서 `next start`가 빌드 때 만든 HTML과 정적 파일을 준다. 요청을 받아 계산하는 것은 `/`의 redirect와 옛 주소 redirect뿐이다. Service 하나로 묶이고 seren-infra Gateway의 HTTPRoute가 이 Service로 보낸다 | FR-117 ~ FR-134, FR-279, FR-280, NFR-13, NFR-40, NFR-41, DR-16 |
| 빌드 Job (2026-11-30 변경. 이전에는 노트북 서버의 배포 명령이었다) | namespace `kibotos-blog-build`, 콘텐츠 노드에 고정 (2026-11-30 정정. 이전에는 블로그 namespace였다. namespace `kibotos-blog`는 `restricted`로 남는다) | 코드와 콘텐츠 폴더로 container image 하나를 만들어 GHCR에 올린다. 운영자 명령(FR-141)이나 `main`의 새 커밋(FR-274)이 띄운다 (4.9) | FR-141, FR-272 ~ FR-276, FR-282, NFR-6 |
| GHCR | GitHub | 블로그 image 저장소. 새 tag는 seren-infra의 Argo CD가 받아 블로그 Deployment에 적용한다 (2026-11-30 추가) | FR-272, FR-273 |
| cache 비우기 Job (2026-11-30 추가) | 블로그 namespace | rollout이 끝나면 Cloudflare API로 cache를 비우고 사이트맵 주소로 다시 채운다 (4.9.9) | FR-277 |
| Cloudflare Web Analytics | Cloudflare | 브라우저가 보낸 beacon을 받아 조회 수와 유입 경로를 집계한다 | FR-175, NFR-30 |
| 콘텐츠 백업 (2026-11-30 변경. 이전에는 노트북 서버의 rclone이었다) | seren-infra rclone CronJob, 콘텐츠 노드 | 콘텐츠 폴더 하나를 Google Drive로 보낸다. 실행, OAuth, 마지막 성공 metric과 alert는 seren-infra 몫이고, 블로그는 대상 폴더와 동기화 전 검사 규칙을 contract로 준다 (4.9.7) | NFR-27, FR-284 |

DB는 없다. 블로그 Pod가 받는 쓰기 요청도 없다. (2026-11-29 추가로 있던 "추가 노드" 행은 2026-11-30에 뺐다. 장애 대비 노드가 없어졌고 Pod 하나가 빠지는 경우는 replica 2 이상이 맡는다. FR-238 ~ FR-241, NFR-36 ~ NFR-38은 SRS에서 삭제됐다. "Cloudflare Tunnel" 행은 seren-infra로 옮겼다. NFR-9도 같이 옮겨졌다)

### 1.2 요청 흐름

1. 방문자, 크롤러, RSS 리더가 `https://kibotos.dev/...`를 요청한다. DNS와 TLS는 Cloudflare edge가 맡는다.
2. edge에 그 주소의 cache가 있으면 edge가 바로 답한다. cluster나 블로그 Pod가 응답하지 못해도 이 경로는 동작한다 (NFR-5). (2026-11-30 변경. 이전에는 "서버가 꺼져 있어도"였다)
3. cache가 없으면 요청이 Tunnel을 타고 seren-infra cluster로 들어와 `cloudflared` → Gateway(HTTPRoute) → 블로그 Service → 블로그 Pod 하나로 간다. Tunnel 뒤의 경로는 seren-infra SDD가 정한다. (2026-11-30 변경. 이전에는 "서버의 `cloudflared`가 loopback의 nginx로, nginx는 활성 Next.js 프로세스로 넘긴다"였다)
4. Next.js는 빌드 때 만들어 둔 HTML이나 정적 파일을 준다. 글, 카테고리, 홈의 HTML은 빌드 때 전부 만들어지고 본문이 들어 있다 (FR-119, FR-120). 같은 image tag의 Pod는 어느 것이 받아도 같은 응답을 준다 (DR-16).
5. 브라우저에서 셸(상단바, 바탕화면 아이콘, 작업 표시줄, 바탕 장면)이 뜬 뒤로는 창을 열 때 문서를 다시 받지 않는다. 글과 카테고리 창은 Next.js의 client-side navigation으로 그 주소의 RSC payload만 받고, 나머지 창은 서버 요청 없이 열리거나 정적 데이터 파일을 받는다 (FR-32, FR-151).
6. `/`는 edge의 redirect 규칙이 `Accept-Language`를 보고 `/kr/`이나 `/en/`으로 307을 준다. cluster까지 오지 않는다 (FR-129, FR-172). 블로그의 `proxy.ts`가 같은 규칙을 한 벌 더 갖고 있어 edge 규칙이 없는 환경(로컬, CI)에서도 같은 응답이 나온다.
7. (2026-11-29 추가. 2026-11-30 변경) 2 ~ 3단계 앞에 seren-infra 공용 점검 Worker가 있다. Worker는 요청을 그대로 넘기고, 돌아온 응답이 origin에 닿지 못했다는 뜻(Tunnel 끊김, 블로그 Pod 없음)이면 seren-infra의 503 점검 화면을 준다. 블로그는 판정 설정만 낸다 (4.12). (이전에는 Worker가 블로그 레포에 있었고, 추가 노드가 붙어 있으면 점검 화면을 주기 전에 대비 hostname으로 한 번 더 보낸다고 적었다. 대비 hostname은 없어졌다)
8. (2026-11-29 추가로 있던 "Tunnel 요청은 늘 노트북 서버의 Tunnel로 간다. 추가 노드에는 대비 경로로만 간다"는 2026-11-30에 뺐다. 노드마다 Tunnel을 두는 구조가 없어졌다)

브라우저가 cluster를 거치지 않고 직접 부르는 외부 서비스는 giscus(댓글), Compiler Explorer(플레이그라운드의 C, C++), Cloudflare Web Analytics(beacon) 셋이고, 개인정보 동의를 수락한 방문자의 브라우저는 Google Analytics 4를, 그 방문자의 글 창은 Google AdSense를 부른다. 둘 다 설정 값이 있는 빌드에서만이다 (2026-11-29 변경. AdSense와 GA4를 더했다).

### 1.3 데이터가 있는 곳

| 데이터 | 위치 | 누가 쓰는가 | 누가 읽는가 |
| --- | --- | --- | --- |
| 글 mdx, 용어사전 jsonl, 이미지, 카테고리 트리 | 콘텐츠 폴더: 콘텐츠 노드(node label은 10절)의 디스크. seren-infra가 `local` PersistentVolume으로 만들고 빌드 namespace(`kibotos-blog-build`)의 PVC로 읽기 전용 mount한다 (레포 밖) (2026-12-01 정정. 이전에는 "블로그 namespace의 PVC"였다) (2026-11-30 변경. 이전에는 "서버의 콘텐츠 폴더") | 글쓴이 | 빌드 Job (FR-282) |
| 테스트용 콘텐츠 | 레포 `tests/fixtures/content/` | Claude | 테스트, CI 빌드 (NFR-25) |
| 빌드 결과 (HTML, RSC payload, JS, CSS), 정적 데이터 파일 (글 목록, 용어사전 글자 파일, 검색 색인, 피드, 사이트맵), 글 이미지, 공유 카드 이미지 | 블로그 container image 안 `/app/.next/`, `/app/public/` (2026-11-30 변경. 이전에는 서버의 release 디렉터리 `.next/`, `public/`였다) | 빌드 Job | 블로그 Pod, 브라우저, RSS 리더, 크롤러 (FR-272) |
| 블로그 image | GHCR. tag는 `<코드 sha7>-<콘텐츠 hash7>` (2026-11-30 추가) | 빌드 Job | seren-infra Argo CD, 다음 빌드 Job(옛 chunk) (FR-273, FR-276) |
| 응답 cache | Cloudflare edge | edge | edge |
| 댓글 | GitHub Discussions (옛 레포) | 방문자 (giscus) | 방문자 (giscus) |
| 화면 설정과 화면 상태 | 방문자 브라우저의 localStorage, sessionStorage | 브라우저 | 브라우저 (DR-12) |
| 조회 집계 | Cloudflare Web Analytics | beacon | 운영자 |
| 콘텐츠 백업 | Google Drive `current/`, `changed/<날짜>/` | seren-infra rclone CronJob (2026-11-30 변경. 이전에는 서버의 rclone) | 운영자 (복구 때) |
| 공지 mdx (2026-11-29 추가) | 콘텐츠 폴더 `notices/` | 운영자 | 빌드 Job |
| 공유 카드 cache 폴더 (2026-11-29 추가. 2026-11-30 변경. 이전에는 서버 배포 루트의 `og-cache/`) | 빌드 namespace(`kibotos-blog-build`)의 PVC(StorageClass `local-path`). 빌드 Job 사이에 남는다 (2026-12-01 정정. 이전에는 "블로그 namespace의 PVC"였다) | 빌드 Job | 빌드 Job (FR-283, NFR-35) |

(2026-11-29 추가로 있던 "노드 목록" 행은 2026-11-30에 뺐다. 노드 명령이 없어졌다)

### 1.4 바깥에서 보이는 것

- 인터넷에서 보이는 것은 Cloudflare edge의 주소뿐이다. 블로그 Pod는 cluster 안의 Service로만 받고 밖으로 포트를 내지 않는다. 들어오는 길(Tunnel, Gateway, NetworkPolicy)은 seren-infra가 만든다. (2026-11-30 변경. 이전에는 "서버의 nginx와 Next.js는 loopback 주소에만 붙고, 서버 방화벽은 들어오는 연결을 원격 접속 경로 말고는 막는다"였다)
- 운영자는 seren-infra가 연 운영 접근 경로(kubectl)로 빌드 Job을 띄운다. cache 비우기 Job이 Cloudflare API로 cache를 비운다. (2026-11-30 변경. 이전에는 "원격 접속으로 서버에 들어가 배포 명령을 돌린다")
- 옛 블로그는 archive.kibotos.dev에서 따로 돌고, 이 시스템과는 `/<locale>/projects/` redirect(FR-131)와 giscus Discussions(FR-72)로만 이어진다.
