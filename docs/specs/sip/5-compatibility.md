## 5. 호환 확인 기록

실행 환경 위험을 실제로 확인한 기록이다. 지금은 전부 설계 전 스파이크(SDD 3절)에서 나온 것이고, 블로그 코드나 블로그 image로 확인한 것은 없다. 아래 표의 노트북 서버와 Google Cloud VM 기록은 Kubernetes 구조로 바꾸기 전의 것이다. 이력으로 남긴다. (2026-11-30 변경. 뒤 두 문장을 더했다)

| 날짜 | 환경 | 확인 | 결과 |
| --- | --- | --- | --- |
| 2026-11-29 | Windows 11, Node.js 24.19.0, Next.js 16.4.6 | 창 route의 정적 생성, 가로채기, redirect, 404, 옛 chunk | 검사 62개 중 62개 통과 (SDD 3.1) |
| 2026-11-29 | 노트북 서버, Ubuntu Server 26.04, Node.js 22.22.1 | symlink로 이은 이미지와 `immutable` 헤더, 옛 chunk, 404 | `curl`로 확인, 통과 (SDD 3.1) |
| 2026-11-29 | 노트북 서버, `cloudflared` 2026.11.2, Cloudflare 무료 플랜 | Tunnel HTTPS, edge cache, 서버를 내렸을 때, `/`의 307 | 계정 단계 8개 중 7개 통과, 24시간 cache는 안 쟀다 (SDD 3.2) |
| 2026-11-29 | 데스크톱 origin, `cloudflared` 2026.10.7, Cloudflare Workers 무료 플랜 | 점검 화면 Worker | 서버가 떠 있을 때 13개 중 13개 같음. 서버를 내리면 cache에 없는 주소가 0.44 ~ 1.03초에 503 (SDD 3.3) |
| 2026-11-29 | 데스크톱, Google Cloud `e2-micro`(Ubuntu 26.04, Node.js 22.22.1, `cloudflared` 2026.11.2) | 한 Tunnel의 `cloudflared` 둘, release를 옮겨 띄우기 | 요청 1,000건이 전부 한 노드로 갔다. 그 노드를 멈추는 동안 70건 중 실패 0건. Windows의 Node.js 24.19.0에서 빌드한 release가 22.22.1에서 `npm ci --omit=dev`(21초) 뒤 떴다 (SDD 3.4) |

### 5.1 발견

1. 운영 버전인 Node.js 24 LTS를 Linux에서 확인한 기록은 아직 없다. Node.js 24의 확인은 Windows(SDD 3.1)였고, 서버와 VM의 확인은 22.22.1이었다. 첫 `Dockerfile` 빌드 뒤 그 image(Node.js 24 Debian slim)에서 SDD 3.1의 HTTP 검사를 다시 돌리고 여기에 적는다 (4.1, SDD 12.2). (2026-11-30 변경. 이전에는 서버에 Node.js 24를 깐 뒤와 추가 노드에서 다시 돌린다고 적었다)
2. Cloudflare 계정의 Browser Cache TTL이 기본값이면 `max-age`가 없는 응답에 `max-age=14400`이 붙는다. "Respect Existing Headers"로 둔다 (SDD 4.9.3). 이 값은 블로그가 seren-infra에 주는 zone 필수 값이다 (NFR-43, 3.3의 5). (2026-11-30 변경. 뒤 문장을 더했다)
3. Tunnel이 끊긴 직후 Worker가 받는 상태는 502였고 2분 뒤에는 530이었다. 둘 다 점검 화면으로 바꿔야 한다. 이 판정은 seren-infra 공용 점검 Worker로 갔고, Gateway가 backend 없을 때 내는 코드도 seren-infra가 cluster 구축 뒤 잰다 (SDD 4.12.2). (2026-11-30 변경. 이전에는 "Worker는 둘 다 바꾼다 (SDD 4.12.2)"였다)
4. 한 Tunnel의 `cloudflared` 여럿에는 요청이 나뉘지 않았고, 어느 쪽이 받을지 고를 수도 없었다(1,000건이 전부 VM). (2026-11-30 변경. 이전에는 이 발견으로 추가 노드를 장애 대비 노드로 두고 노드마다 Tunnel을 두기로 했다고 적었다. 그 구조는 돌려 보지 않은 채 Kubernetes 구조로 바뀌었다. cluster에서 Tunnel 뒤 요청을 나누는 것은 Gateway와 Service이고 seren-infra가 정한다)
5. HTML이 cache된 주소는 `rsc` 헤더만 붙은 요청에도 같은 HTML을 준다. `_rsc` query를 cache key에서 빼지 않는다 (SDD 3.2).
