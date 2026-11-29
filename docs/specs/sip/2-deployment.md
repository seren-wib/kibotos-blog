## 2. 배포 절차

`main`에 합쳐도 사이트는 바뀌지 않는다. 운영자가 서버에서 `deploy`를 돌려야 코드와 콘텐츠가 나간다 (SDD 11.1, FR-141). 명령의 단계별 처리와 실패 처리는 SDD 4.9.2의 표가, 노드가 둘일 때의 차이는 4.9.6의 표가 기준이다. 여기에는 운영자가 하는 일의 순서를 적는다.

1. 코드를 바꿨으면 PR의 CI가 통과한 뒤 `main`에 합친다. 콘텐츠를 바꿨으면 서버의 콘텐츠 폴더에 파일을 넣는다.
2. 원격 접속으로 기본 노드에 들어간다.
3. `deploy`를 돌린다. 명령은 `git pull`, release 만들기, 콘텐츠 검사와 빌드, 쉬는 색 띄우기, 상태 확인, nginx 전환, cache 비우기, cache 채우기, 옛 release 정리를 차례로 한다 (SDD 4.9.2의 1 ~ 12단계).
4. 출력의 끝줄에서 걸린 시간, 반영된 글 수, 마지막 백업 시각을 보고, 종료 코드가 0인지 본다. 백업 경고 줄이 있으면 2.1의 마지막 행을 따른다.
5. 4.2의 릴리스 확인을 돈다.

### 2.1 멈추는 조건

| 조건 | 사이트에 생기는 일 | 운영자가 하는 일 |
| --- | --- | --- |
| 다른 배포나 노드 명령이 lock을 잡고 있다 | 바뀌지 않는다 | 끝나기를 기다린다 |
| `git pull --ff-only` 실패, `npm ci` 실패 | 바뀌지 않는다 | 출력의 오류를 고친다 |
| 콘텐츠 검사나 빌드 실패 (NFR-6) | 이전 빌드가 계속 나간다 | 출력에 적힌 파일을 고치고 다시 돌린다 |
| 추가 노드에 SSH가 닿지 않아 release를 보내지 못한다 (SDD 4.9.6의 4a) | 바뀌지 않는다 | Google Cloud 콘솔에서 VM 상태를 본다. 바로 못 고치면 VM을 콘솔에서 멈추고 `deploy node remove --force <이름>`으로 목록에서 뺀 뒤 다시 돌린다. 강제로 뺀 VM은 지운다 (2.3) |
| 새 프로세스의 상태 확인 실패 (노드가 둘이면 한 노드라도) | 새 프로세스를 내리고 어느 노드도 전환하지 않는다 | journal에서 프로세스 오류를 본다 |
| nginx 전환 실패 | 활성 포트 파일을 되돌린다. 노드가 둘이면 이미 전환한 노드도 되돌린다 | nginx 설정을 확인한다 |
| 전환 뒤 cache 비우기 실패 | 서버는 새 빌드이고 edge에는 옛 응답이 남는다. 명령은 경고만 찍는다 | `deploy`를 다시 돌린다 |
| cache 채우기 실패 | 경고만 찍는다. 채우지 못한 주소는 서버가 꺼지면 점검 화면이 된다 | 다시 돌릴지 정한다 |
| 마지막에 노드의 release가 서로 다르다 (NFR-37) | 노드마다 다른 화면이 나갈 수 있다 | `deploy status`로 어느 노드인지 보고, 고치기 전에는 그 노드를 뺀다 |
| 마지막 백업이 24시간보다 오래됐다는 경고 (NFR-27) | 바뀌지 않는다. 배포는 0으로 끝난다 | `journalctl -u kibotos-backup`으로 실패 원인을 본다. 콘텐츠 폴더 검사에서 멈췄으면 폴더를 확인하고, 인증 오류면 3.4의 1a를 다시 한다. 고친 뒤 백업 서비스를 한 번 돌린다 |

### 2.2 롤백

| 대상 | 방법 | 비고 |
| --- | --- | --- |
| 코드나 콘텐츠 | `deploy rollback`. 직전 release로 SDD 4.9.2의 5 ~ 11단계를 돈다. 빌드는 하지 않는다 | release는 3개만 남는다. 콘텐츠 폴더는 되돌리지 않으므로, 다음 `deploy` 전에 폴더의 파일을 고친다. 지운 파일은 Drive의 `changed/<날짜>/`에 있다 (SDD 4.9.7) |
| 점검 화면 Worker | 개발 기기에서 `wrangler rollback`으로 직전 버전을 올린다. 급하면 `kibotos.dev/*` route를 먼저 뗀다 | route를 떼면 원래 응답이 나가지만, 서버가 꺼진 동안에는 Cloudflare 오류 화면이 되고 추가 노드로 넘기지도 않는다 |
| edge 규칙 | Cloudflare 대시보드에서 그 규칙을 끄고 `deploy/cloudflare.md`의 값과 대조한다 | 바꾼 뒤 cache를 비운다 |
| 추가 노드 | `deploy node remove <이름>`. SSH가 닿지 않으면 VM을 콘솔에서 멈춘 뒤 `--force` | 기본 노드만으로 서비스한다 |
| DNS 전환 | `kibotos.dev`의 DNS 레코드를 전환 전에 적어 둔 값으로 돌리고 Worker route를 뗀다 (SDD 11.4) | 옛 Vercel 프로젝트에 `kibotos.dev` 도메인이 붙어 있어야 되돌아간다. 그래서 전환 뒤 14일 동안 떼지 않는다 (2.5의 13). archive의 noindex는 host 조건이라 그대로 둔다 |

### 2.3 추가 노드

노드를 붙이는 때는 운영자가 정한다. 붙이기 전에 3.8의 1 ~ 7이 끝나 있어야 한다. 순서는 SDD 4.9.6의 `deploy node add`, `deploy node remove`, `deploy status`를 따른다. 추가 노드는 기본 노드가 답하지 못하는 동안에만 요청을 받는다 (SDD 4.9.6). 노드를 뺀 뒤 VM, 디스크, 고정 외부 주소를 지우는 것은 Google Cloud 콘솔에서 따로 한다 (NFR-26). 시험용 VM은 무료 체험 기간(2027-02-27까지) 동안 띄워 두고, 크레딧이 낸 금액은 비용 확인에서 0원으로 친다 (SPMP 8.1).

SSH가 닿지 않는 노드를 뺄 때는 이 순서다 (SDD 4.9.6의 `--force`).

1. Google Cloud 콘솔에서 그 VM을 멈춘다. 멈추면 대비 hostname이 응답하지 않아 Worker는 점검 화면을 낸다.
2. 기본 노드에서 `deploy node remove --force <이름>`을 돌리고, 묻는 자리에 노드 이름을 다시 친다.
3. `deploy status`에 그 노드가 없는지 본다.
4. 그 VM은 다시 켜지 않고 지운다. 다시 쓰려면 새 VM으로 3.8을 처음부터 한다.

### 2.4 점검 화면 Worker

서버의 `deploy`와 별개다. 문구나 모양 등 Worker 빌드에 들어가는 코드를 바꿨을 때만 운영자가 개발 기기에서 `npm run deploy:worker`를 돌린다 (SDD 4.12.1). 올리기 전에 단위 테스트를 통과시키고, 올린 뒤 STP 8.1의 9를 시험용 route나 `kibotos.dev`에서 확인한다. 서버를 내려야 하는 확인(STP 8.1의 8)은 시험용 route에서만 한다. route는 `wrangler.toml`에 없으므로 올려도 바뀌지 않는다. 붙이고 떼는 것은 대시보드에서 한다. 대비 hostname 목록(`FALLBACK_ORIGINS`)과 비밀 헤더 값(`FALLBACK_KEY`)은 `wrangler secret put`으로 넣고, 비밀 값을 바꾸면 WAF 규칙의 값도 같이 바꾼다 (3.3의 9, 3.8의 6).

### 2.5 DNS 전환

SDD 11.4의 순서에 값과 확인을 붙인다. 조건은 STP 9.1의 항목이 전부 `☑`인 것이다. `kibotos.dev`와 `archive.kibotos.dev`의 도메인을 바꾸는 일은 prod 변경이라, 바꿀 값을 개발자에게 보여주고 승인을 받은 뒤 한다. 2026-11-29에 밖에서 요청해 보니 `kibotos.dev`는 `Server: Vercel` 헤더와 함께 307을 줬고 `www.kibotos.dev`는 응답이 없었다. 지금 `kibotos.dev` 레코드는 Cloudflare proxy를 거치지 않는(DNS only) 레코드다.

| 순서 | 하는 일 | 값 | 확인 | 개발자 몫 |
| --- | --- | --- | --- | --- |
| 1 | 시험용 hostname으로 확인한다 | Tunnel A의 ingress에 시험용 hostname → 서버 loopback의 nginx 포트. Cache Rule, Single Redirect 2개, Worker route는 그 hostname에만 건다. 설정 값은 SDD 4.9.3. 서버의 `WARM_ORIGIN`은 시험용 hostname이다 | STP 8.1의 1 ~ 19 | 계정 작업 승인 |
| 2 | 전환 전 자료를 받아 둔다 | `kibotos.dev`의 지금 DNS 레코드(종류, 이름, 값, proxy 여부, TTL)를 레포 밖에 적는다. Search Console의 404 목록과 리디렉션 목록 | 적은 값만으로 되돌릴 수 있는지 읽어 본다. 목록은 STP 8.1의 10에서 쓴다 | 목록 내려받기 |
| 3 | 옛 블로그에 archive 주소를 붙인다 | Vercel 프로젝트에 `archive.kibotos.dev`를 더하고, Vercel이 알려 주는 DNS 레코드를 Cloudflare에 DNS only로 넣는다. 옛 레포 `headers()`에 `has` host 조건으로 `X-Robots-Tag: noindex`를 건다 | STP 8.2의 20 | Vercel 도메인 설정, 옛 레포 배포 승인 |
| 4 | `kibotos.dev`의 edge 설정을 먼저 넣는다. 레코드를 바꾸자마자 cache 규칙과 `/` redirect가 있게 하려는 것이다. 버린 것: 레코드를 바꾼 뒤에 넣기 (넣을 때까지 `/`의 307이 서버의 `proxy.ts`에만 기대 서버가 꺼지면 `/`가 점검 화면이 되고, cache 규칙이 없어 그동안 요청이 전부 서버로 간다). 결정 기록은 SDD 12.1 (협의 결정) (2026-11-29 변경. 이전에는 "(Claude Sonnet 5.5 제안, 협의 전)"이었다. 개발자가 같은 날 동의했다) | SDD 4.9.3의 Always Use HTTPS, Cache Rule, Single Redirect 2개, Browser Cache TTL, Web Analytics. Always Use HTTPS와 Browser Cache TTL은 hostname이 아니라 zone 전체 설정이다. proxy를 거치는 hostname에만 걸리므로 DNS only인 지금의 `kibotos.dev`와 archive는 영향을 받지 않을 것으로 본다 | 넣은 뒤 `kibotos.dev`와 archive의 상태 코드와 응답 헤더가 전과 같다 | 계정 작업 승인 |
| 5 | 하루 전에 TTL을 낮춘다 | `kibotos.dev` 레코드의 TTL을 60초로 바꾼다. DNS only 레코드라 이 TTL이 resolver가 옛 값을 쥐고 있는 시간이다 | 바꾼 지 하루(옛 TTL보다 긴 시간)가 지났다 | DNS 변경 |
| 6 | Tunnel A의 ingress에 `kibotos.dev`를 더한다 | 서버의 `cloudflared` 설정에 `kibotos.dev` → nginx 포트 줄을 더하고 `cloudflared`를 다시 띄운다. 레코드가 아직 Vercel을 가리키므로 방문자에게는 바뀌는 것이 없다 | 시험용 hostname이 그대로 200이다 | |
| 7 | `kibotos.dev`를 Tunnel에 붙인다 | 옛 레코드를 지우지 않고 그 자리에서 Tunnel A를 가리키는 proxy CNAME으로 고친다. 레코드 종류가 달라 고칠 수 없으면 Cloudflare DNS의 batch API로 지우기와 만들기를 한 요청에 보낸다. 대시보드의 Tunnel 화면에서 public hostname을 더하지 않는다. 옛 레코드가 있으면 거기서 막힌다 (SDD 12.1). batch API의 동작은 실행 전에 Cloudflare 문서로 확인한다 | 응답에 `cf-ray` 헤더가 있고 `Server: Vercel`이 없다. 응답이 새 블로그다. `X-Robots-Tag: noindex`가 없다 | DNS 변경 |
| 8 | Worker route를 붙인다 | `kibotos.dev/*`, 한도를 넘었을 때 Fail open | 서버가 떠 있을 때 표본 주소의 응답이 붙이기 전과 같다 (FR-237) | 계정 작업 승인 |
| 9 | cache를 비우고 채운다 | 서버 환경 변수 파일에서 `WARM_ORIGIN`을 지우고 `deploy`를 한 번 돌린다 | 4.2 | |
| 10 | 전환을 확인한다 | | STP 8.2의 21, STP 9.2. 실패하면 2.2의 DNS 전환 롤백 | |
| 11 | 사이트맵을 낸다 | Search Console에 `https://kibotos.dev/sitemap.xml` | Search Console이 받았다고 표시한다 | 제출 |
| 12 | 시험용 설정을 지운다 (SPMP 8.1, 개발자 결정) | 시험용 hostname의 DNS 레코드, ingress 줄, 규칙, Worker route, noindex Transform Rule. STP 8.1의 2, 7, 8처럼 서버를 내리거나 깨진 빌드를 넣는 행을 다시 돌려야 하면 그때 시험용 hostname을 다시 만든다 | 시험용 hostname이 응답하지 않는다 | 삭제 승인 |
| 13 | 14일 뒤 옛 도메인을 정리한다 | 옛 Vercel 프로젝트에서 `kibotos.dev` 도메인을 뗀다. `kibotos.dev` 레코드의 TTL을 Auto로 돌린다 | `kibotos.dev`가 그대로 새 블로그다 | Vercel 도메인 설정 |
| 14 | 7일 뒤 Worker 요청 수를 본다 | Cloudflare 대시보드의 Workers 요청 수, 7일치 | 하루 최대값을 적는다. 무료 한도(하루 10만 건)의 절반을 넘으면 SDD 12.2의 "Worker의 하루 요청 수"를 다시 정한다 | |
