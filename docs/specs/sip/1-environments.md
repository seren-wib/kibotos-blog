## 1. 환경

| 환경 | 주소 | 용도 | 배포 방법 |
| --- | --- | --- | --- |
| 로컬 | `localhost` | 개발과 테스트. 콘텐츠는 fixture다 | `npm run build` 뒤 `next start`. 개발 중에는 개발 서버. `Dockerfile`을 로컬에서 빌드해 띄워 볼 수 있다 |
| CI | GitHub Actions 안 | PR 검사. 콘텐츠는 fixture이고 시크릿이 없다 | 배포하지 않는다. `Dockerfile`을 push 없이 빌드해 본다 (SDD 10.3). 워크플로 `ci.yml`은 아직 없다 (STP 7) |
| cluster | `https://kibotos.dev` | 운영. 실제 콘텐츠 폴더 | 빌드 Job이 image를 GHCR에 올리고, seren-infra의 Image Updater와 Argo CD가 블로그 Deployment에 rollout한다 (2절). 빌드 Job은 `main`의 새 코드 커밋이나 운영자의 `deploy/build.sh`로 돈다 (SDD 4.9.2). (2026-11-30 변경. 이전에는 환경 이름이 "서버"였고 운영자가 기본 노드에서 `deploy`를 돌렸으며, 점검 화면 Worker는 개발 기기에서 따로 올렸다) |
| cluster, 전환 전 | 시험용 hostname | DNS를 바꾸기 전에 실제 cluster, 실제 Cloudflare, 실제 콘텐츠로 확인한다 (STP 8.1) | 따로 두는 환경이 아니라 같은 블로그 Pod에 hostname을 하나 더 붙인 것이다. 블로그는 contract의 hostname 파일에 그 이름을 더하고, Tunnel과 Gateway에 붙이는 것은 seren-infra 작업이다 (SDD 11.4). 응답에 `X-Robots-Tag: noindex`를 붙인다 (3.3의 3). 전환이 끝나면 지운다 (SPMP 8.1, 2.5의 12). (2026-11-30 변경. 이전에는 서버 환경의 같은 프로세스에 Tunnel ingress 한 줄을 더했다) |

preview 환경은 두지 않는다 (SDD 11.2). 새 image는 readiness probe를 통과한 Pod만 요청을 받는다 (SDD 4.9.8). archive.kibotos.dev는 옛 블로그(Vercel)이고 이 시스템의 환경이 아니다. 이 문서는 전환 때 필요한 도메인 연결만 다룬다. (2026-11-30 변경. 이전에는 추가 노드가 서버 환경에 들고 추가 노드의 대비 hostname은 환경이 아니라고 적었다. 장애 대비 노드가 없어졌다)

환경 변수와 시크릿의 이름, 설정 위치는 SDD 10.1의 표를, 블로그가 seren-infra에 적는 workload contract 값은 SDD 10.2의 표를 따른다. 값은 어디에도 적지 않는다.

### 1.1 배치

(2026-11-30 변경. 이전 그림은 노트북 서버의 `cloudflared`, nginx, blue/green `next start`, release 폴더, 배포 명령, 백업 timer와, Google Cloud VM의 추가 노드, 둘 사이의 SSH 전송이었다) (2026-11-30 정정. 이전에는 빌드 Job을 블로그 namespace 안에 그렸다)

방문자 요청은 Cloudflare edge, seren-infra의 점검 Worker, Tunnel, Gateway를 지나 블로그 Pod 둘 중 하나가 받는다. Tunnel 뒤의 구성(노드, Gateway, Argo CD)은 seren-infra가 정하고, 그림에는 블로그가 기대는 부품만 그린다 (SDD 1, 11.3).

```mermaid
flowchart LR
  visitor[방문자] --> edge["Cloudflare edge: Cache Rule, / Redirect (블로그 규칙)"]
  edge --> worker["점검 Worker (seren-infra)"]
  worker --> tunnel["Tunnel, Gateway (seren-infra)"]
  subgraph cluster["seren-infra cluster"]
    tunnel --> pods["블로그 Deployment: Pod 2개, namespace kibotos-blog"]
    job["빌드 Job, namespace kibotos-blog-build, 콘텐츠 노드에 고정"]
    content[(콘텐츠 폴더 PVC, 읽기 전용)] --> job
    og[(공유 카드 cache PVC)] <--> job
    purge[cache 비우기 Job]
  end
  operator["운영자: deploy/build.sh"] --> job
  poll["blog-build-poll (5분마다 main)"] --> job
  job -- push --> ghcr[(GHCR 블로그 image)]
  ghcr -- 직전 image 2개의 .next/static --> job
  ghcr --> argo["Image Updater, Argo CD (seren-infra)"]
  argo -- rollout --> pods
  argo -- PostSync --> purge
  purge --> cfapi[Cloudflare API]
  content -. 백업 (seren-infra) .-> drive[(Google Drive)]
```

### 1.2 소프트웨어

(2026-11-30 변경. 이전 표는 두 노드의 Ubuntu Server, NodeSource의 Node.js 24, `cloudflared`, nginx, 기본 노드의 rclone, 추가 노드의 swap 2 GB, 개발 기기의 `wrangler`였다. OS, `cloudflared`, rclone은 seren-infra SIP로 옮겼고, nginx와 swap은 없어졌고, `wrangler`는 점검 Worker와 함께 seren-infra로 갔다)

| 소프트웨어 | 어디에 | 버전과 설치 방법 |
| --- | --- | --- |
| Node.js 24 LTS Debian slim base image | 블로그 image, 빌드 Job의 `build` container | `Dockerfile`에 digest로 고정한다. 버전을 올리는 것은 그 한 줄이다 (NFR-39, SDD 4.9.1) |
| tools image | 빌드 Job의 `fetch` container | 레포 `deploy/tools.Dockerfile`로 만든다. clone, 콘텐츠 hash, 앞 Job 기다리기, GHCR tag 확인을 한다 (SDD 4.9.2의 1 ~ 3단계) |
| BuildKit rootless | 빌드 Job의 `image` container (namespace `kibotos-blog-build`) | image를 만든다 (SDD 4.9.2의 6단계). push는 다음 `push` container다 (7단계). seccomp는 `Unconfined`이고 AppArmor profile은 `Localhost` `rootlesskit`이다. `push` container는 seccomp와 AppArmor 예외가 없다. namespace `kibotos-blog`는 `restricted`다 (SDD 12.1). (2026-11-30 정정. 이전에는 6단계가 GHCR에 push하고, seccomp와 AppArmor를 `Unconfined`로 둬야 하며 정책 허용은 확인 전이라고 적었다) |
| `kubectl` | 개발 기기 | `deploy/build.sh`가 seren-infra의 운영 접근 경로로 빌드 Job을 만들고 log를 따라간다 (SDD 4.9.2). 접근 경로의 설치는 seren-infra SIP를 따른다 |
| Docker(buildx) | 개발 기기, CI | `Dockerfile`을 push 없이 빌드해 본다 (SDD 10.3) |
| Kubernetes, Gateway, `cloudflared`, Argo CD, Image Updater, 콘텐츠 백업, 점검 Worker | seren-infra | seren-infra SIP를 따른다 |
