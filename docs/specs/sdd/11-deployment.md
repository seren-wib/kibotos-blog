## 11. 배포

절차의 세부는 SIP가 맡는다. 여기에는 브랜치 모델, 환경, 배치만 적는다. 빌드 Job의 순서는 4.9.2, rollout은 4.9.8에 있다. (2026-11-30 변경. 이전에는 "배포 명령의 순서는 4.9.2에 있다")

### 11.1 브랜치 모델

- `main` 하나가 배포 기준이다. 작업은 `main`에서 딴 브랜치에서 하고 PR로 합친다. 합치려면 CI(lint, type check, 테스트)가 통과해야 한다 (NFR-24).
- `main`에 합치면 5분 안에 `blog-build-poll`이 새 커밋을 보고 빌드 Job을 돈다. 성공하면 Image Updater와 Argo CD가 rollout한다 (FR-274). 콘텐츠만 바뀐 것은 운영자가 `deploy/build.sh`를 돌려야 나간다 (FR-141). 둘 다 같은 빌드 Job이고 그 순간의 코드와 콘텐츠를 같이 넣는다. (2026-11-30 변경. 이전에는 "`main`에 합쳐도 사이트가 바뀌지 않는다. 운영자가 서버에서 배포 명령을 돌려야 나간다") (Claude Opus 5.5 결정, 개발자 위임)
- 문서만 바뀐 PR은 새 image를 만들지 않는다. 코드 sha7은 `main`의 마지막 커밋이 아니라 `docs/`, `spikes/`, `*.md` 밖을 바꾼 마지막 커밋에서 가져오므로, 문서만 바뀌면 tag가 같아 빌드 Job이 건너뛴다 (4.9.2의 1, 3단계). 그래서 문서 PR이 edge cache를 비우지 않는다. `docs-sync` 워크플로가 문서를 빌드한다.

### 11.2 환경

| 환경 | 주소 | 콘텐츠 | 용도 |
| --- | --- | --- | --- |
| 로컬 | `localhost` | fixture | 개발, 단위·화면·종단 테스트 |
| CI | GitHub Actions 안 | fixture | PR 검사 (NFR-25) |
| cluster (2026-11-30 변경. 이전에는 서버) | `https://kibotos.dev` | 실제 콘텐츠 폴더 | 운영 |

preview 환경은 두지 않는다. 새 image는 readiness probe를 통과한 Pod만 요청을 받고, 통과하지 못하면 rolling update가 멈춰 옛 Pod가 계속 받는다 (4.9.8). 전환 전에는 같은 Pod에 시험용 hostname을 하나 더 붙여 실제 콘텐츠로 확인한다 (11.4). (2026-11-30 변경. 이전에는 "서버가 한 대이고, 새 빌드는 전환 전에 쉬는 색의 포트에서 상태 확인을 받는다")

### 11.3 배치

(2026-11-30 변경. 이전 표는 Next.js 프로세스(blue, green), nginx, `cloudflared`, 콘텐츠 폴더, edge 규칙, 점검 화면 Worker, 추가 노드, 콘텐츠 백업이 전부 노트북 서버나 Cloudflare에 있었다. nginx와 추가 노드는 뺐고, `cloudflared`와 점검 Worker와 백업 실행은 seren-infra로 옮겼다)

| 부품 | 어디에 | 어떻게 뜨는가 |
| --- | --- | --- |
| 블로그 Deployment (replica 2) | seren-infra cluster의 블로그 namespace, worker node 아무 곳 | Argo CD가 seren-infra `projects/kibotos-blog/manifests/`를 적용한다. image tag는 Image Updater가 바꾼다 (4.9.8) |
| 빌드 Job | namespace `kibotos-blog-build`, 콘텐츠 노드(`content=kibotos-blog`) (2026-11-30 정정. 이전에는 "같은 namespace"였다) | `blog-build-poll` CronJob(5분마다) 또는 운영자의 `deploy/build.sh` (4.9.2) |
| cache 비우기 Job | 같은 namespace | Argo CD PostSync hook (4.9.9) |
| 콘텐츠 폴더 | 콘텐츠 노드의 디스크 | 글쓴이가 파일을 넣는다. seren-infra가 PersistentVolume으로 내주고 콘텐츠 백업 CronJob이 Google Drive로 동기화한다 (NFR-27) |
| edge 규칙 (cache, redirect, noindex) | Cloudflare | 대시보드에서 한 번 넣는다. 값은 `deploy/cloudflare.yaml`. zone 설정은 seren-infra 기본값 (4.9.3) |
| 점검 판정 설정 | seren-infra 공용 점검 Worker | 운영자가 `dist/maintenance/config.json`을 seren-infra 레포에 PR로 넣으면 그 레포의 CI가 배포한다 (4.12.1) |

### 11.4 전환

kibotos.dev를 옛 블로그에서 이 서버로 옮기는 날의 순서다. 각 단계의 값과 확인은 SIP에 적는다.

1. cluster에서 실제 콘텐츠로 빌드해 시험용 hostname으로 확인한다. 시험용 hostname을 Tunnel과 Gateway에 붙이는 것은 seren-infra 작업이고, 블로그는 contract의 hostname 파일에 그 이름을 더한다. (2026-11-30 변경. 이전에는 "서버에서 실제 콘텐츠로 빌드해 Tunnel의 시험용 hostname으로 확인한다") 옛 사이트맵 주소 279개와 redirect 규칙 표본을 돌린다 (NFR-21).
2. 옛 블로그에 `archive.kibotos.dev`를 붙이고 noindex를 건다 (NFR-28). noindex는 요청 host가 `archive.kibotos.dev`일 때만 붙게 건다(옛 레포 `next.config.js` `headers()`의 `has` host 조건으로 `X-Robots-Tag: noindex`). 옛 배포 하나가 이 단계부터 3단계까지 두 host를 같이 내보내기 때문이다. host 조건 없이 걸면 그 사이 `kibotos.dev`도 noindex가 된다. 확인: `kibotos.dev` 응답에 noindex가 없고 `archive.kibotos.dev` 응답에는 있다. (2026-11-29 변경. 이전에는 모든 화면에 noindex를 건다고만 적었다)
3. `kibotos.dev`를 Tunnel에 붙인다. Tunnel public hostname과 DNS 레코드는 seren-infra 작업이고, DNS 변경이라 개발자가 한다. (2026-11-30 변경. 이전에는 "DNS 변경이라 개발자가 한다"만 적었다) 확인: 바뀐 뒤 `kibotos.dev` 응답에 noindex가 없다.
4. Search Console에 사이트맵을 다시 낸다.

(2026-11-29 추가. 2026-11-30 변경) 점검 Worker의 route는 1단계에서 시험용 hostname에 먼저 붙여 확인하고, 3단계에서 `kibotos.dev`를 Tunnel에 붙인 뒤 `kibotos.dev/*`에 붙인다. route를 붙이는 것은 seren-infra 작업이다. 확인: 블로그 Pod가 떠 있을 때 표본 주소의 응답이 Worker를 붙이기 전과 같다 (FR-237). (이전에는 블로그 레포의 Worker였다)

되돌리기는 `kibotos.dev`의 DNS 레코드를 옛 값으로 돌리는 것이다. (2026-11-29 추가) 그래서 되돌릴 수 있는 기간(전환 뒤 14일) 동안 옛 Vercel 프로젝트에서 `kibotos.dev` 도메인을 떼지 않는다. 떼면 DNS를 돌려도 Vercel이 그 host를 받지 않는다. 시험용 hostname은 전환이 끝나면 지운다(개발자 결정). STP 8.1에서 블로그 Deployment를 0으로 내리거나 깨진 빌드를 넣는 행을 다시 돌려야 하면 (2026-11-30 변경. 이전에는 "서버를 내리거나") 그때 다시 만든다. 지운 채로 두면 그 행을 운영 `kibotos.dev`에서 돌리게 되기 때문이다.
