## 4. 설치 테스트

같은 확인을 두 번 적지 않는다. 실제 환경에서 도는 확인의 하는 일과 통과 기준은 STP 8절의 리허설 표에 있고 결과는 STP 9절에 적는다. 여기에는 언제 어느 확인을 도는지와, 리허설 표에 없는 설치 확인을 적는다. cluster, 노드, Tunnel, 백업 실행의 설치 테스트는 seren-infra SIP에 있다. (2026-11-30 변경. 뒤 문장을 더했다)

### 4.1 첫 배포 직후

(2026-11-30 변경. 이전 목록은 서버 재부팅 뒤 `current` release의 프로세스, nginx, `cloudflared`가 뜨는지, 들어오는 길이 원격 접속뿐이고 nginx와 Next.js가 loopback에만 붙는지, nginx access log와 journal, 환경 변수 파일 권한 600, 백업 되살리기와 `deploy status`의 백업 시각이었다. 노드 재부팅과 들어오는 길은 seren-infra 설치 테스트로 옮겼고, 백업은 3.4로 갔다)

- ☐ 시험용 hostname에서 STP 8.1을 전부 돈다. STP 8.2는 전환하는 날에 돈다 (2.5).
- ☐ 블로그 Pod 하나를 지우면 손대지 않아도 새 Pod가 `Ready`가 되고 공개 주소가 200이다 (SDD 4.9.1). 지우는 동안의 5xx 0건은 STP 8.1의 NFR-41 행이 본다.
- ☐ 블로그 Deployment와 빌드 Job manifest의 env와 Secret 이름이 SDD 10.1 표와 같다. `scripts/check-contract.ts`가 빠진 것과 남는 것 0개다 (FR-281).
- ☐ 글 주소를 요청한 뒤 블로그 Pod log, Gateway access log, Hubble L7 flow에 그 요청 단위 기록(방문자 주소, 요청 경로)이 없다 (NFR-44, DR-12, SDD 9). (2026-11-30 변경. 이전에는 nginx access log와 journal)
- ☐ 블로그 image의 모든 layer에서 secret scan이 0건이다 (NFR-42). seren-infra 레포의 블로그 Secret이 SOPS로 암호화된 채로만 있고, 빌드 Job log에 시크릿 값이 찍히지 않는다 (SDD 10.3). (2026-11-30 변경. 이전에는 환경 변수 파일 권한 600)
- ☐ 블로그 image package가 public이고 로그인하지 않은 `docker pull`이 된다 (3.5의 2).
- ☐ 콘텐츠 백업이 한 번 성공했고 빈 폴더로 되살릴 수 있다 (3.4).
- ☐ 시험용 hostname의 응답에 `X-Robots-Tag: noindex`가 있다 (3.3의 3).
- ☐ 블로그 hostname의 edge 규칙이 `deploy/cloudflare.yaml`과 같다(`scripts/check-edge.ts`, FR-287). zone 설정이 필수 값 넷과 같고(NFR-43), 응답 본문을 고치는 기능 셋이 꺼져 있다 (3.3의 5, NFR-45. 2026-11-30 추가).
- ☐ image 안 `node --version`의 major가 24다 (NFR-39). 창 route 스파이크(SDD 3.1)의 HTTP 검사를 그 image에서 다시 돌린 결과를 5절에 적었다 (5.1의 1, SDD 12.2). (2026-11-30 변경. 이전에는 "Linux와 Node.js 24에서 위 확인을 돌린 결과")

### 4.2 릴리스마다

(2026-11-30 변경. 이전에는 `deploy`의 종료 코드와 찍힌 글 수, cache 비우기와 백업 경고, 노드가 둘일 때 release 이름이 같은지를 봤다. 노드 행은 없어졌고, 백업은 seren-infra alert가 알린다)

- ☐ 빌드 Job이 `Complete`이고, Job log 끝줄에 찍힌 글 수가 콘텐츠 폴더에서 기대한 수와 같다.
- ☐ Argo CD의 블로그 Application이 Job log의 tag로 `Healthy`이고, 블로그 Deployment의 image tag가 그것이다. PostSync hook이 성공했다.
- ☐ 공개 주소의 `/kr/`, `/en/`, 최신 글 주소, `/feed.xml`이 200이다.
- ☐ `/`가 `Accept-Language: ko-KR`이면 `/kr/`로, `en-US`면 `/en/`으로 307이다 (FR-172).
- ☐ Job log에 `latest-build` push 경고가 없고, PostSync에 cache 채우기 경고가 없다.
- ☐ `Dockerfile`, 빌드 Job, manifest, edge 설정, 점검 판정 설정을 바꾼 릴리스면 STP 8절에서 그 경로의 행을 다시 돈다.

### 4.3 추가 노드를 붙인 뒤

(삭제, 2026-11-30, 장애 대비 노드가 없어졌다) 이전에는 추가 노드 `cloudflared`의 enable 시점, 대비 hostname의 비밀 헤더, 평소 요청이 기본 노드로 가는지, `cloudflared`를 내린 상태의 SSH를 봤다. Pod나 노드 하나가 빠지는 확인은 NFR-40, NFR-41의 STP 행이 맡는다.
