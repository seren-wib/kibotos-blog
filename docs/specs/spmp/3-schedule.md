## 3. 작업과 일정

마감은 정하지 않았다(8.2 미결). 예상 작업량은 AI 코딩 에이전트와 함께 하는 작업 세션 수로 적은 추정치이고, 잰 값이 아니다. 단계마다 개발자 확인을 받은 뒤 다음 단계로 넘어간다. 구현은 TDD로 한다: 실패하는 테스트 커밋 → 구현 커밋 → 정리 커밋 순서다.

| 단계 | 작업 | 산출물 | 예상 작업량 |
| --- | --- | --- | --- |
| 선행 (끝) | 노트북 서버 OS 설치, 원격 접속, 방화벽 | 서버 구축 기록 (레포 밖) | 끝 (2026-11-28). 이 노트북이 첫 homelab worker 노드가 된다 |
| 선행 | seren-infra cluster: control plane, worker 노드 가입, CNI, Argo CD, Gateway, Tunnel과 `cloudflared` (2026-11-30 추가. 2026-12-01 변경. 이전에는 "control plane VM"으로 seren-infra 세부를 적었다) | `seren-wib/seren-infra` 문서와 설정 | seren-infra 일정. 블로그의 구현 순서 3 중 cluster 배포가 이것을 기다린다 |
| 선행 (끝) | UI 시안 | Claude Design 캔버스 artboard 24개, UI 결정 기록 | 끝 (2026-11-29, 개발자 확정, 캔버스 v49) |
| 0 계획 | 범위, 위험, 비용 (2026-11-29 변경. 이전에는 "범위, 차수, 위험, 비용"이었다) | SPMP (`docs/specs/spmp/`) | 1세션. Kubernetes 구조로 다시 쓰기 1세션 (2026-11-30 추가) |
| 0~2 다시 쓰기 (2026-11-30 추가) | Kubernetes 구조와 레포 분리 반영. 0단계 ID 예약 → 1단계 SPMP, SRS, SDD 동시 → 2단계 STP, SIP (SDD 머지 뒤) → 3단계 README, CONTRIBUTING, 문서 목록 | 각 문서의 PR | 세션 7개 안팎 (추정) |
| 1 요구사항 | 시안과 옛 블로그에서 요구사항 뽑기, 옛 URL 구조와 리다이렉트 정리 | SRS (`docs/specs/srs/`) | 1~2세션 |
| 2 설계 | 아키텍처, 창 관리자 상태, route 구조, 콘텐츠 읽는 방식, 배포 방식 (2026-11-30 변경. 배포 방식은 image 빌드, Helm values, Argo CD rollout이다) | SDD (`docs/specs/sdd/`) | 1~2세션 |
| 2 설계 | 스파이크 4개 (5.2 위험): 창 route, 서버 노출, 점검 화면 Worker, 노드 둘 (2026-11-29 변경. 이전에는 스파이크 2개, 2세션이었다. 뒤의 둘을 더했다. 같은 날 앞서 "아직 돌리지 않았다"라고 적었고, 넷 다 돌렸다. 서버 노출의 24시간 cache 측정과 노드의 하루 청구액은 재지 않았다) (2026-11-30 추가. 노드 둘 스파이크의 결론은 장애 대비 노드가 없어져 설계에 쓰지 않는다. 점검 화면 Worker 스파이크는 seren-infra 공용 Worker의 참고 자료다) | `spikes/<name>/`, SDD 3절 | 4세션 |
| 2 설계 | 테스트 계획, CI | STP (`docs/specs/stp/`) | 1세션 |
| 레포 문서 | README, CONTRIBUTING, CLAUDE.md | 레포 루트 문서 | 1세션 |
| 3 구현 | 아래 구현 순서대로 전부 (TDD) | 코드와 테스트, 자산 목록 | 12~19세션 |
| 4 배포 | cluster 배포(Argo CD Application, Helm values), CDN, 점검 화면 설정, DNS 전환, archive.kibotos.dev, Search Console 사이트맵 제출, AdSense 광고 단위 확인 | SIP (`docs/specs/sip/`), STP 인수 체크리스트 | 3세션 |
| 5 유지보수 | 의존성 갱신, 콘텐츠 백업 복구 연습, 장애 대응 | SMP (`docs/specs/smp/`) | 1세션 + 상시 |

(2026-11-29 변경. 이전에는 구현과 배포를 1차(8~12세션, 2세션)와 2차(3~5세션, 1세션)로 나눠 네 줄로 적었다. 차수를 없애 한 줄씩으로 합쳤고, 점검 화면과 Google Cloud 노드 배포 몫으로 구현 1~2세션을 더했다.) (2026-11-30 변경. 4 배포의 "서버 배포"를 cluster 배포로 바꿨다. 구현 12~19세션은 그대로 둔다. Google Cloud 노드 배포 몫이 빠지고 Dockerfile, 빌드 Job, Helm values 몫이 들어와 비슷하다고 본 추정이고, 잰 값이 아니다.)

구현 순서는 다음과 같다. 문서는 나누지 않고, 코드가 들어가는 순서만 정한다. (2026-11-30 변경. Kubernetes 배포 기준으로 순서 3을 image 빌드와 cluster 배포로 바꾸고 순서 6을 지웠다. 8.1) (2026-11-30 같은 날 변경. image 빌드(Dockerfile, tag)와 container 시험을 순서 3에서 빼 순서 1 뒤의 1a로 당겼다. 뒤 번호는 그대로다. 8.1)

| 순서 | 묶음 | 이유 |
| --- | --- | --- |
| 1 | 시안의 그림·글꼴·커서 파일을 출처 목록과 함께 레포로 옮기기 | 뒤의 화면이 전부 이 파일을 쓴다 |
| 1a (2026-11-30 추가) | container image 빌드(Dockerfile, tag)와 container 시험. 앱이 빈 화면 하나일 때부터 image로 빌드하고 container 안에서 시험한다 | 테스트 용이성이다. 순서 2의 기능을 만들 때마다 배포와 같은 환경에서 확인하고, 빌드 환경 문제가 첫날 드러난다. cluster 없이 CI와 로컬에서 한다. CI는 image를 push하지 않는다. 빌드 Job과 GHCR push는 cluster가 있어야 확인할 수 있어 순서 3이다 |
| 2 | 콘텐츠 읽기, 셸, 창 관리자, 창 화면, 바탕 장면, 주소와 검색 색인 | 옛 블로그에 있던 기능과 색인 요건이다. 이것이 없으면 DNS를 바꿀 수 없다 |
| 3 | 빌드 Job과 GHCR push, Helm values와 Argo CD rollout, CDN cache 비우기와 되돌리기, 점검 판정 설정(locale prefix 목록과 페이지 경로 규칙), 공지사항, 개인정보처리방침 (2026-11-30 변경. 이전에는 "서버 배포, CDN, 점검 화면, 공지사항, 개인정보처리방침"이었다) (2026-11-30 같은 날 변경. "점검 화면 HTML과 경로 규칙"을 점검 판정 설정으로 바꿨다. 점검 HTML은 seren-infra가 갖는다. SRS 7.1) (2026-11-30 같은 날 변경. "container image 빌드(Dockerfile, 빌드 Job, tag, GHCR push)" 중 Dockerfile과 tag를 1a로 옮기고 빌드 Job과 GHCR push는 남겼다) | 전환 전에 cluster에서 확인해야 한다. 빌드 Job, GHCR push, rollout, cache 비우기, 되돌리기, 점검 판정 설정은 seren-infra cluster와 contract(SRS 3.15)가 준비된 뒤에 한다 (2026-11-30 추가. 같은 날 변경. 이전에는 "image 빌드와 container 시험(FR-272, FR-279, FR-280)은 cluster 없이 CI와 로컬에서 먼저 하고, rollout과 cache 비우기는 seren-infra cluster와 contract(SRS 3.15)가 준비된 뒤에 한다"였다). 공지사항은 점검 일정을 미리 알리는 수단이라 점검 화면과 같이 들어간다. 개인정보처리방침은 수집하는 데이터 목록과 함께 전환 때부터 있어야 한다 (2026-11-29 변경. 개인정보처리방침을 더했다) |
| 4 | 부팅 화면, 우클릭 메뉴, NEW! 표시, 달토끼, 공유 카드 이미지 | 옛 블로그에 없던 화면이라 늦어도 잃는 기능이 없다 |
| 5 | 개인정보 동의 카드, AdSense 광고 단위, 쿠키를 쓰는 방문 분석 | 광고와 쿠키는 동의 카드가 있어야 켤 수 있어 셋이 같이 들어간다. 광고는 사이트 승인도 받아야 한다. 이것이 들어가기 전에는 쿠키를 쓰는 것이 없어 동의 카드도 필요 없다 (2026-11-29 변경. 이전에는 AdSense 광고 단위만 있었다) |
| 6 | (2026-11-30 삭제. 장애 대비 노드 구조가 없어졌다. 노드와 failover는 seren-infra 몫이다) Google Cloud 노드 배포 | 기본 노드가 끊겼을 때 요청을 넘겨받는 장애 대비 노드다. 서버 구축 작업이 VM을 만든 뒤에 한다 (2026-11-29 변경. 이전에는 "노트북의 자원이 실제로 모자랄 때 쓴다"라고 적었다) |

DNS 전환은 구현이 전부 끝나기를 기다리지 않는다. STP 인수 체크리스트에서 "전환 필수"로 표시한 항목(순서 1 ~ 3의 요구사항. 1a를 포함한다)이 통과하면 전환할 수 있다.

외부 선행 조건 (개발자 계정으로만 할 수 있는 것):

| 조건 | 필요한 단계 | 상태 |
| --- | --- | --- |
| Drive `projects-docs/kibotos-blog` 폴더와 Google Docs 생성 | 문서 동기화 | 폴더와 Docs 4개(SPMP, SRS, SDD, STP)를 만들었다 (2026-11-29. 이전에는 안 함). SIP의 Doc도 만들었다 (2026-11-29 변경. 이전에는 "SIP와 SMP의 Docs는 그 문서를 쓸 때 만든다"였다). SMP의 Doc은 그 문서를 쓸 때 만든다 |
| CDN 계정과 kibotos.dev DNS 변경 권한 | 4 배포 | CDN은 Cloudflare로 정했다 (SDD 12.1. 이전에는 "SDD에서 고름"이었다). 계정에서 시험용 hostname의 Tunnel, 규칙, Worker를 돌려 봤다 (SDD 3.2 ~ 3.4). 2026-11-30에 `kibotos.dev` DNS를 seren-infra Tunnel로 전환했다 (2026-12-01 변경. 이전에는 "`kibotos.dev`의 DNS는 바꾸지 않았다"였다) |
| archive.kibotos.dev 도메인 연결 (Vercel 도메인 설정) | 4 배포 | 완료 (2026-11-30, Vercel `archive.kibotos.dev` verified 및 Cloudflare DNS only CNAME 연결. 2026-12-01 변경. 이전에는 "안 함. prod 변경이라 값 확인 후 승인"이었다) |
| Search Console 속성 확인, 사이트맵 제출 | 4 배포 | 속성은 있다(`sc-domain:kibotos.dev`, 색인 252개. 2026-11-29 확인. 이전에는 확인 전이었다). 2026-12-01에 `https://kibotos.dev/sitemap.xml`을 재제출해 성공했다(발견된 페이지 271개. 2026-12-01 변경. 이전에는 "사이트맵 제출은 전환 때 한다"였다) |
| AdSense 사이트 승인 | 3 구현의 순서 5 | `public/ads.txt`와 `google-adsense-account` meta 태그를 넣고 2026-12-01에 `kibotos.dev` 검토를 요청했다(승인 대기. 2026-12-01 변경. 이전에는 "승인 받지 못함 (2026-11-29 개발자 확인)"이었다) |
| Cloudflare Workers 사용 (점검 화면) | 4 배포 | 무료 플랜에서 되는 것을 시험용 hostname의 Worker로 확인했다 (SDD 3.3). 블로그의 Worker와 `kibotos.dev/*` route는 안 함. 하루 요청 수는 안 쟀다 (2026-11-29 변경. 이전에는 "안 함. 무료 플랜으로 되는지는 SDD 미결"이었다). 공용 점검 Worker와 route는 seren-infra가 만든다. 블로그는 점검 판정 설정만 낸다 (2026-11-30 추가. 같은 날 변경. 이전에는 "HTML과 경로 규칙만 낸다"였다) |
| GHCR에 블로그 image push (2026-11-30 추가) | 3 구현의 순서 3 | 안 함. 빌드 Job이 쓰는 push token은 SDD 10에 이름만 둔다 |
| seren-infra cluster와 블로그 namespace, Argo CD Application (2026-11-30 추가) | 3 구현의 순서 3, 4 배포 | 안 함. seren-infra 일정이다 |
| Google Cloud 프로젝트와 VM | 없음 (2026-11-30 변경) | 블로그의 선행 조건이 아니다. 시험용 VM을 띄웠던 프로젝트 `kibotos-blog`는 2026-11-29 23:03 KST에 지웠다(2026-12-29까지 복구 가능). control plane VM은 seren-infra가 만든다 (2026-11-30 변경. 이전에는 "프로젝트와 시험용 VM 1대를 만들어 SDD 3.4에 썼고, 무료 체험 기간(2027-02-27까지) 동안 띄워 둔다. 블로그를 올리는 노드 설정은 안 함"이었다) |
