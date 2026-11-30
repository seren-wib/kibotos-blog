## 2. 배포 절차

(2026-11-30 변경. 이전에는 "`main`에 합쳐도 사이트는 바뀌지 않는다. 운영자가 서버에서 `deploy`를 돌려야 코드와 콘텐츠가 나간다"였고, 운영자가 원격 접속으로 기본 노드에 들어가 `deploy`를 돌린 뒤 출력의 끝줄을 봤다)

코드와 콘텐츠는 같은 빌드 Job으로 나간다. 빌드 Job이 image를 GHCR에 올리면 seren-infra의 Image Updater가 새 tag를 보고 Argo CD가 블로그 Deployment에 rollout하며, rollout이 끝나면 PostSync hook이 cache를 비우고 채운다 (SDD 4.9.1, 11.1). 단계별 처리와 실패 처리는 SDD 4.9.2의 표, rollout 값은 4.9.8, cache는 4.9.9가 기준이다. 여기에는 운영자가 하는 일의 순서를 적는다.

코드를 바꿨을 때 (FR-274):

1. PR의 CI가 통과한 뒤 `main`에 합친다 (NFR-24).
2. 5분 안에 `blog-build-poll`이 새 커밋을 보고 빌드 Job을 돈다. 운영자가 할 일은 없다. 문서만 바뀐 PR은 코드 sha7이 그대로라 빌드 Job이 건너뛴다 (SDD 11.1).
3. Argo CD의 블로그 Application이 새 tag로 `Healthy`이고 PostSync hook이 성공했는지 본다.
4. 4.2의 릴리스 확인을 돈다.

콘텐츠를 바꿨을 때 (FR-141):

1. 콘텐츠 폴더에 파일을 넣는다. 쓰는 중인 글은 `draft: true`로 둔다. 코드 커밋으로 시작한 빌드도 그 순간의 콘텐츠를 같이 넣기 때문이다 (SDD 4.9.2). 콘텐츠 노드에 닿는 경로는 seren-infra SIP를 따른다.
2. 개발 기기에서 `deploy/build.sh`를 돌린다. 명령은 빌드 Job을 만들고, Job log를 끝까지 따라간 뒤, Application이 새 tag로 `Healthy`가 될 때까지 기다린다 (SDD 4.9.2).
3. 출력의 끝줄에서 tag, 걸린 시간, 반영된 글 수를 보고 종료 코드가 0인지 본다. "바뀐 것 없음"이 찍혔으면 tag가 GHCR에 이미 있어 rollout이 없다.
4. 4.2의 릴리스 확인을 돈다.

### 2.1 멈추는 조건

(2026-11-30 변경. 이전 표는 lock, `git pull`과 `npm ci` 실패, 콘텐츠 검사와 빌드 실패, 추가 노드 SSH, 새 프로세스 상태 확인, nginx 전환, cache 비우기와 채우기, 노드 release 불일치, 백업 경고의 아홉 행이었다. 추가 노드 SSH, nginx 전환, 노드 release 불일치는 그 구조와 함께 없어졌다. 백업 경고는 seren-infra monitoring의 alert로 갔다 (SDD 4.9.7))

| 조건 | 사이트에 생기는 일 | 운영자가 하는 일 |
| --- | --- | --- |
| 먼저 만들어진 빌드 Job이 아직 돈다 (FR-275) | 바뀌지 않는다. 새 Job은 앞 Job이 끝날 때까지 기다린다 | 기다린다 |
| clone, 콘텐츠 hash, `npm ci` 실패 (SDD 4.9.2의 1 ~ 3단계와 4단계의 `npm ci`) | 바뀌지 않는다. Job이 `Failed`다 | Job log의 오류를 고치고 다시 돌린다 |
| 콘텐츠 검사나 빌드 실패 (NFR-6) | image를 push하지 않아 이전 image가 계속 나간다 | Job log에 적힌 파일을 고치고 `deploy/build.sh`를 다시 돌린다. 실패한 Job은 같은 입력으로 다시 돌지 않는다(`backoffLimit: 0`) |
| image 빌드나 tag push 실패 | 같다 | Job log를 본다. GHCR 인증 오류면 push token을 새로 발급해 seren-infra의 SOPS Secret `ghcr-push`를 바꾼다 (3.2의 1) |
| tag push 뒤 `latest-build` push만 실패 | 새 image는 나간다. Job log에 경고가 남는다 | 다음 빌드가 옛 chunk를 한 단계 덜 넣는다 (SDD 4.9.2의 7단계). (2026-11-30 정정. 이전에는 6단계였다. push는 7단계다) 바로 한 번 더 빌드할지 정한다 |
| 새 Pod의 readiness probe 실패 (FR-280) | rolling update가 멈추고 옛 Pod가 계속 받는다 (`maxUnavailable: 0`, SDD 4.9.8) | 새 Pod의 log를 본다. 바로 못 고치면 2.2의 되돌리기로 직전 tag에 둔다 |
| PostSync의 cache 비우기 실패 (FR-277) | 블로그 Pod는 새 image이고 edge에는 옛 응답이 남는다. Argo CD sync가 실패로 보인다 | Argo CD에서 다시 sync해 hook을 다시 돌린다 (SDD 4.9.9) |
| PostSync의 cache 채우기 실패 | 경고만 찍는다. 채우지 못한 주소는 블로그 Pod가 응답하지 못하면 점검 화면이 된다 | 다시 sync할지 정한다 |

### 2.2 롤백

(2026-11-30 변경. 이전 표의 코드·콘텐츠 행은 `deploy rollback`으로 직전 release를 다시 띄우는 것이었고, 점검 화면 Worker 행은 `wrangler rollback`, 추가 노드 행은 `deploy node remove`였다)

| 대상 | 방법 | 비고 |
| --- | --- | --- |
| 코드나 콘텐츠 (FR-278) | 블로그 Deployment를 직전 image tag로 돌린다. 직전 tag는 지금 image의 `org.kibotos.prev` label에 있다. 되돌리는 절차(Image Updater 커밋 되돌리기와 새 tag 막기)는 seren-infra SIP를 따른다 (SDD 4.9.10). rollout이 끝나면 PostSync가 cache를 비운다 | 콘텐츠 폴더는 되돌리지 않으므로, 마지막 빌드에서만 있던 글 주소는 cache를 비운 뒤 404다. 다음 빌드 전에 폴더의 파일을 고치고, 새 tag를 막은 것은 seren-infra 절차로 푼다. 블로그 image는 GHCR에서 지우지 않는다 |
| 점검 판정 설정 | seren-infra 레포에 넣은 `config.json` PR을 되돌린다. 그 레포의 CI가 Worker를 다시 배포한다 (SDD 4.12.1) | 점검 Worker 자체와 route를 떼는 것은 seren-infra SIP를 따른다 |
| edge 규칙 | Cloudflare 대시보드에서 그 규칙을 끄거나 이전 값으로 돌린다. `deploy/cloudflare.yaml`도 같은 PR에서 그 값으로 되돌리고, `scripts/check-edge.ts`가 다른 것 0개를 내는지 본다 (FR-287) | 바꾼 뒤 cache를 비운다 (2026-11-30 변경. 이전에는 값 파일이 `deploy/cloudflare.md`였다) |
| workload contract 값 | 값을 바꾼 seren-infra PR과 블로그 PR을 둘 다 되돌린다 (2.6) | Argo CD가 되돌린 값으로 sync하고 PostSync가 cache를 비운다 |
| DNS 전환 | `kibotos.dev`의 DNS 레코드를 전환 전에 적어 둔 값으로 돌린다. `kibotos.dev/*`의 Worker route를 떼는 것은 seren-infra 작업이다 (SDD 11.4) | 옛 Vercel 프로젝트에 `kibotos.dev` 도메인이 붙어 있어야 되돌아간다. 그래서 전환 뒤 14일 동안 떼지 않는다 (2.5의 13). archive의 noindex는 host 조건이라 그대로 둔다 |

### 2.3 추가 노드

(삭제, 2026-11-30, 장애 대비 노드가 없어졌다) 이전에는 Google Cloud VM을 붙이고 빼는 순서(`deploy node add`, `deploy node remove`, `--force`)와 무료 체험 기간 동안의 시험용 VM을 적었다. 노드를 더하고 빼는 것은 seren-infra SIP를 따르고, 블로그 Pod가 노드 하나를 잃어도 버티는 것은 NFR-40, NFR-41이 맡는다 (SDD 4.9.8).

### 2.4 점검 판정 설정

(2026-11-30 변경. 이전 제목은 "점검 화면 Worker"였고, 운영자가 개발 기기에서 `npm run deploy:worker`로 블로그 레포의 Worker를 올리고 `FALLBACK_ORIGINS`와 `FALLBACK_KEY`를 `wrangler secret put`으로 넣었다. 점검 Worker는 seren-infra 공용 Worker가 되었고 대비 hostname은 없어졌다)

블로그 image 빌드와 별개다. 페이지 경로 규칙이나 locale prefix 목록(`src/maintenance/rules.ts`)을 바꿨을 때만 이 순서로 한다 (SDD 4.12.1).

1. 단위 테스트(FR-285, FR-286의 표본 주소)를 통과시킨다.
2. `npm run build:maintenance`로 `dist/maintenance/config.json`을 만든다.
3. 그 파일을 seren-infra 레포 `workers/maintenance/projects/kibotos-blog/`에 PR로 넣는다. 그 레포의 CI가 Worker를 다시 배포한다.
4. 배포된 뒤 블로그 Pod가 떠 있을 때 표본 주소의 응답이 바뀌지 않았는지 본다 (FR-237, STP 8.1). 블로그 Pod를 내려야 하는 확인은 시험용 hostname에서만 한다.

### 2.5 DNS 전환

SDD 11.4의 순서에 값과 확인을 붙인다. 조건은 STP 9.1의 항목이 전부 `☑`인 것이다. `kibotos.dev`와 `archive.kibotos.dev`의 도메인을 바꾸는 일은 prod 변경이라, 바꿀 값을 개발자에게 보여주고 승인을 받은 뒤 한다. Tunnel public hostname, Gateway, DNS 레코드, Worker route를 바꾸는 것은 seren-infra 작업이고, 그 레포의 SIP 절차로 한다. 이 표의 "값" 열에 seren-infra 작업이라고 적은 행은 블로그가 그 결과를 확인만 한다. (2026-11-30 변경. 이전에는 Tunnel ingress와 DNS 레코드, Worker route를 이 표에서 직접 바꿨다) 2026-11-29에 밖에서 요청해 보니 `kibotos.dev`는 `Server: Vercel` 헤더와 함께 307을 줬고 `www.kibotos.dev`는 응답이 없었다. 지금 `kibotos.dev` 레코드는 Cloudflare proxy를 거치지 않는(DNS only) 레코드다.

| 순서 | 하는 일 | 값 | 확인 | 개발자 몫 |
| --- | --- | --- | --- | --- |
| 1 | 시험용 hostname으로 확인한다 | 시험용 hostname을 Tunnel과 Gateway에 붙이고 Worker route를 거는 것은 seren-infra 작업이다. 블로그는 contract의 hostname 파일에 그 이름을 두고(3.2의 3), Cache Rule과 Single Redirect 2개는 `deploy/cloudflare.yaml`의 값에서 hostname 조건만 시험용 hostname으로 바꿔 걸고, noindex Transform Rule을 더한다(3.3의 3, 4). `blog-purge-env`의 `WARM_ORIGIN`은 시험용 hostname이다 (2026-11-30 변경. 이전에는 "Tunnel A의 ingress에 시험용 hostname → 서버 loopback의 nginx 포트", "서버의 `WARM_ORIGIN`") | STP 8.1 전부 | 계정 작업 승인 |
| 2 | 전환 전 자료를 받아 둔다 | `kibotos.dev`의 지금 DNS 레코드(종류, 이름, 값, proxy 여부, TTL)를 레포 밖에 적는다. Search Console의 404 목록과 리디렉션 목록 | 적은 값만으로 되돌릴 수 있는지 읽어 본다. 목록은 STP 8.1의 옛 주소 행(NFR-21)에서 쓴다 | 목록 내려받기 |
| 3 | 옛 블로그에 archive 주소를 붙인다 | Vercel 프로젝트에 `archive.kibotos.dev`를 더하고, Vercel이 알려 주는 DNS 레코드를 Cloudflare에 DNS only로 넣는다. 옛 레포 `headers()`에 `has` host 조건으로 `X-Robots-Tag: noindex`를 건다 | STP 8.2의 archive noindex 행(NFR-28) | Vercel 도메인 설정, 옛 레포 배포 승인 |
| 4 | `kibotos.dev`의 edge 설정을 먼저 넣는다. 레코드를 바꾸자마자 cache 규칙과 `/` redirect가 있게 하려는 것이다. 버린 것: 레코드를 바꾼 뒤에 넣기 (넣을 때까지 `/`의 307이 블로그 Pod의 `proxy.ts`에만 기대 Pod가 응답하지 못하면 `/`가 점검 화면이 되고, cache 규칙이 없어 그동안 요청이 전부 cluster로 간다). 결정 기록은 SDD 12.1 (협의 결정) (2026-11-29 변경. 이전에는 "(Claude Sonnet 5.5 제안, 협의 전)"이었다. 개발자가 같은 날 동의했다) (2026-11-30 변경. 괄호 안의 "서버"를 "블로그 Pod", "cluster"로 바꿨다) | `deploy/cloudflare.yaml`의 Cache Rule, Single Redirect 2개, Web Analytics. Always Use HTTPS와 Browser Cache TTL은 zone 설정이라 seren-infra가 갖고, 블로그는 3.3의 5에서 필수 값과 같은지만 본다 (SDD 4.9.3, NFR-43). zone 설정은 proxy를 거치는 hostname에만 걸리므로 DNS only인 지금의 `kibotos.dev`와 archive는 영향을 받지 않을 것으로 본다 (2026-11-30 변경. 이전에는 SDD 4.9.3의 다섯 설정을 이 행에서 다 넣었다) | 넣은 뒤 `kibotos.dev`와 archive의 상태 코드와 응답 헤더가 전과 같다 | 계정 작업 승인 |
| 5 | 하루 전에 TTL을 낮춘다 | `kibotos.dev` 레코드의 TTL을 60초로 바꾼다. DNS only 레코드라 이 TTL이 resolver가 옛 값을 쥐고 있는 시간이다 | 바꾼 지 하루(옛 TTL보다 긴 시간)가 지났다 | DNS 변경 |
| 6 | Tunnel에 `kibotos.dev`를 더한다 | seren-infra 작업이다. 블로그 hostname 파일에는 `kibotos.dev`가 처음부터 있다(SDD 10.2). 레코드가 아직 Vercel을 가리키므로 방문자에게는 바뀌는 것이 없다 (2026-11-30 변경. 이전에는 서버의 `cloudflared` 설정에 `kibotos.dev` → nginx 포트 줄을 더했다) | 시험용 hostname이 그대로 200이다 | |
| 7 | `kibotos.dev`를 Tunnel에 붙인다 | seren-infra 작업이고, DNS 변경이라 개발자가 한다 (SDD 11.4). 옛 레코드를 지우고 새로 만드는 사이에 비는 시간이 없게 하는 방법도 그 SIP가 정한다 (2026-11-30 변경. 이전에는 옛 레코드를 그 자리에서 proxy CNAME으로 고치거나 batch API로 지우기와 만들기를 한 요청에 보내는 방법을 이 행에 적었다) | 응답에 `cf-ray` 헤더가 있고 `Server: Vercel`이 없다. 응답이 새 블로그다. `X-Robots-Tag: noindex`가 없다 | DNS 변경 |
| 8 | Worker route를 붙인다 | seren-infra 작업이다. `kibotos.dev/*` (2026-11-30 변경. 이전에는 이 행에서 route를 붙이고 한도를 넘었을 때 Fail open으로 뒀다) | 블로그 Pod가 떠 있을 때 표본 주소의 응답이 붙이기 전과 같다 (FR-237) | 계정 작업 승인 |
| 9 | cache를 비우고 채운다 | seren-infra 레포의 `blog-purge-env`에서 `WARM_ORIGIN`을 지우는 PR을 넣는다. Argo CD가 sync하면 PostSync가 cache를 비우고 `SITE_URL`로 채운다 (SDD 4.9.9). 빌드는 하지 않는다 (2026-11-30 변경. 이전에는 서버 환경 변수 파일에서 지우고 `deploy`를 돌렸다) | 4.2 | |
| 10 | 전환을 확인한다 | | STP 8.2의 DNS 전환 뒤 행, STP 9.2. 실패하면 2.2의 DNS 전환 롤백 | |
| 11 | 사이트맵을 낸다 | Search Console에 `https://kibotos.dev/sitemap.xml` | Search Console이 받았다고 표시한다 | 제출 |
| 12 | 시험용 설정을 지운다 (SPMP 8.1, 개발자 결정) | 블로그 몫: hostname 파일에서 시험용 hostname을 빼는 seren-infra PR, 그 hostname에 건 Cache Rule, Single Redirect, noindex Transform Rule. seren-infra 몫: 시험용 hostname의 Tunnel public hostname, DNS 레코드, Worker route. STP 8.1에서 블로그 Deployment를 0으로 내리거나 깨진 빌드를 넣는 행을 다시 돌려야 하면 그때 시험용 hostname을 다시 만든다 (SDD 11.4) (2026-11-30 변경. 이전에는 "ingress 줄"과 "서버를 내리거나"였다) | 시험용 hostname이 응답하지 않는다 | 삭제 승인 |
| 13 | 14일 뒤 옛 도메인을 정리한다 | 옛 Vercel 프로젝트에서 `kibotos.dev` 도메인을 뗀다. `kibotos.dev` 레코드의 TTL을 Auto로 돌린다 | `kibotos.dev`가 그대로 새 블로그다 | Vercel 도메인 설정 |
| 14 | (2026-11-30 옮김) 7일 뒤 Worker 요청 수를 본다 | 공용 점검 Worker의 미결로 seren-infra가 이어받았다 (SDD 12.2). 이전에는 Workers 요청 수의 하루 최대값을 무료 한도의 절반과 견줬다 | | |

### 2.6 workload contract 값 바꾸기 (2026-11-30 추가)

블로그가 seren-infra `projects/kibotos-blog/`에 적는 값(SDD 10.2)이나 블로그 Pod와 빌드 Job이 받는 env, Secret 이름(SDD 10.1)을 바꿀 때의 순서다. 두 레포에 PR이 하나씩 생긴다 (SDD 12.1).

1. 블로그 PR에서 SDD 10절 표를 고친다. 코드가 그 값을 쓰면 같은 PR에서 고친다.
2. 같은 값을 seren-infra PR에서 고친다. 시크릿 값은 SOPS로 암호화한 채로만 넣는다 (SDD 10.3).
3. seren-infra PR을 먼저 머지한다. 블로그 CI의 `scripts/check-contract.ts`는 seren-infra 레포를 받아 대조하므로(FR-281, SDD 4.9.11), 그 뒤에 블로그 PR의 대조가 빠진 것과 남는 것 0개로 통과한다.
4. 블로그 PR을 머지한다. 빌드 때 박히는 값(`blog-build-env`의 `NEXT_PUBLIC_*`, `SITE_URL`)을 바꿨으면 `deploy/build.sh`로 다시 빌드해야 사이트에 나간다. 실행 때 읽는 값만 바꿨으면 Argo CD sync로 끝난다.
5. 4.2를 돈다.
