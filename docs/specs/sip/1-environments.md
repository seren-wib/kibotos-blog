## 1. 환경

| 환경 | 주소 | 용도 | 배포 방법 |
| --- | --- | --- | --- |
| 로컬 | `localhost` | 개발과 테스트. 콘텐츠는 fixture다 | `npm run build` 뒤 `next start`. 개발 중에는 개발 서버 |
| CI | GitHub Actions 안 | PR 검사. 콘텐츠는 fixture이고 시크릿이 없다 | 배포하지 않는다. 워크플로 `ci.yml`은 아직 없다 (STP 7) |
| 서버 | `https://kibotos.dev` | 운영. 실제 콘텐츠 폴더 | 운영자가 기본 노드에서 `deploy` (2절). 점검 화면 Worker는 개발 기기에서 따로 올린다 (2.4) |
| 서버, 전환 전 | Tunnel의 시험용 hostname | DNS를 바꾸기 전에 실제 서버, 실제 Cloudflare, 실제 콘텐츠로 확인한다 (STP 8.1) | 따로 두는 환경이 아니라 서버 환경의 같은 프로세스에 hostname을 하나 더 붙인 것이다. 응답에 `X-Robots-Tag: noindex`를 붙인다 (3.3의 3). 전환이 끝나면 지운다 (SPMP 8.1, 2.5의 12) |

preview 환경은 두지 않는다 (SDD 11.2). 추가 노드는 서버 환경에 든다 (SDD 10). 추가 노드의 대비 hostname은 점검 화면 Worker만 부르는 경로이고 환경이 아니다 (SDD 4.9.6). archive.kibotos.dev는 옛 블로그(Vercel)이고 이 시스템의 환경이 아니다. 이 문서는 전환 때 필요한 도메인 연결만 다룬다.

환경 변수와 시크릿의 이름, 설정 위치는 SDD 10절의 표를 따른다. 값은 어디에도 적지 않는다.

### 1.1 배치

평소 요청은 기본 노드가 받는다. Worker는 기본 노드가 답하지 못한 요청만 추가 노드의 Tunnel로 다시 보낸다 (SDD 4.12.2). 노드마다 Tunnel이 따로다.

```mermaid
flowchart LR
  visitor[방문자] --> edge[Cloudflare edge]
  edge --> worker[점검 화면 Worker]
  subgraph primary["기본 노드: 노트북 서버"]
    tunnel1["cloudflared (Tunnel A)"] --> nginx1[nginx] --> next1["next start: blue 또는 green"]
    next1 --> release1[(release)]
    deploy[deploy 명령] --> release1
    content[(콘텐츠 폴더)] --> deploy
    timer[백업 timer] --> content
  end
  subgraph failover["추가 노드: Google Cloud VM"]
    tunnel2["cloudflared (Tunnel B)"] --> nginx2[nginx] --> next2[next start]
    next2 --> release2[(release)]
  end
  worker -- kibotos.dev --> tunnel1
  worker -. 기본 노드가 답하지 못할 때, 대비 hostname .-> tunnel2
  deploy -. SSH로 release와 이미지 .-> release2
  timer -. rclone .-> drive[(Google Drive)]
```

### 1.2 소프트웨어

| 소프트웨어 | 어디에 | 버전과 설치 방법 |
| --- | --- | --- |
| Ubuntu Server | 기본 노드, 추가 노드 | 스파이크 때 두 곳 다 26.04였다. 추가 노드의 OS는 Ubuntu다 (SPMP 8.1) |
| Node.js | 두 노드 | 24 LTS, NodeSource apt 저장소 (SDD 12.1). 노드끼리 major가 같은지는 `deploy node add`가 본다 (SDD 4.9.6) |
| `cloudflared` | 두 노드 | Cloudflare apt 저장소. systemd 서비스로 띄운다. Tunnel은 locally managed이고 ingress 틀은 레포 `deploy/cloudflared.yml`이다 (SDD 12.1). 추가 노드에서는 설치 때 enable하지 않는다 (3.8의 5) |
| nginx | 두 노드 | 배포판 패키지. 설정 틀은 레포 `deploy/nginx.conf` (구현 때 만든다) |
| rclone | 기본 노드 | 배포판 패키지. 콘텐츠 폴더 백업 (3.4, SDD 4.9.7) |
| swap 2 GB | 추가 노드 | swap 파일. 배포 중 `next start` 둘과 `npm ci`가 같이 돌 때의 메모리 (SDD 4.9.6) |
| `wrangler` | 개발 기기 | 점검 화면 Worker 배포. 레포의 개발 의존성으로 둔다 |
