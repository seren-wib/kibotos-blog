### 3.15 인프라 contract

2026-11-30 추가. 블로그가 seren-infra cluster 위에서 지키는 조건과, 블로그가 seren-infra에 넘기는 설정이다. cluster를 설치하고 운영하는 사람은 블로그 앱 코드를 읽지 않고 이 절과 SDD 10만 본다. 값(port, 경로, label 이름, env 이름)은 SDD 10에 있고 여기에는 적지 않는다. Cloudflare zone 설정의 필수 값은 NFR-43과 NFR-45다 (2026-11-30 같은 날 변경. NFR-45를 더했다). 점검 화면 자체(문구, 언어, 응답, 렌더링)는 seren-infra가 갖고, 블로그는 점검 판정에 쓰는 설정만 낸다(FR-285, FR-286). (2026-11-30 같은 날 변경. 앞 문장을 더했다)

| ID | 요구사항 | 검증 |
| --- | --- | --- |
| FR-279 | 블로그 container는 port 하나에서 HTTP를 받는다. (2026-11-30 추가) | image를 container로 띄워 그 port로 `/kr/`를 `curl`하면 200이고, container가 listen하는 port가 그것 하나다. |
| FR-280 | 블로그 container는 요청을 받을 준비가 끝난 뒤에만 health URL에 200을 준다. (2026-11-30 추가) | container 시작부터 1초 간격으로 health URL을 부르면 첫 200 전의 응답은 전부 200이 아니고, 첫 200 뒤 fixture 글 주소도 200이다. |
| FR-281 | 블로그 Pod와 빌드 Job이 받는 env와 Secret 이름은 SDD 10 표에 있는 것뿐이다. (2026-11-30 추가) | 블로그 Deployment와 빌드 Job manifest의 env·Secret 이름 집합과 SDD 10 표를 스크립트로 대조해 빠진 것과 남는 것이 0개다. |
| FR-282 | 빌드 Job은 콘텐츠 폴더 노드 label이 붙은 노드에서만 돌고, 콘텐츠 폴더를 읽기 전용으로 mount한다. (2026-11-30 추가) | Job manifest의 `nodeSelector`가 그 label이고 콘텐츠 volume이 `readOnly`다. (2026-11-30 같은 날 변경. 이전에는 "node affinity가 그 label"이었다. SDD 4.9.2가 `nodeSelector`로 정했다) Job 안에서 콘텐츠 폴더에 파일을 쓰면 실패한다. |
| FR-283 | 공유 카드 이미지 cache 폴더는 빌드 Job이 끝나도 지워지지 않는 자리에 있다. NFR-35의 전제다. (2026-11-30 추가) | 빌드 두 번 사이에 cache 폴더의 파일 수와 이름이 같다. |
| FR-284 | 콘텐츠 백업은 Drive로 동기화하기 전에 콘텐츠 폴더를 검사하고, 검사가 실패하면 동기화하지 않는다. 검사는 `category-tree.json`이 있고 `.mdx` 파일 수가 직전 성공 때의 절반 이상인지다. 백업을 돌리는 수단은 seren-infra 몫이고 검사 규칙은 블로그 몫이다. (2026-11-30 추가) | `.mdx`를 절반 넘게 지운 fixture 폴더로 백업을 돌리면 0이 아닌 코드로 끝나고 Drive 쪽 파일 수가 그대로다. |
| FR-285 | 블로그는 점검 판정에 쓰는 설정을 seren-infra 공용 점검 Worker의 설정 형식으로 낸다. 그중 이 FR은 locale prefix 목록(`/kr/`, `/en/`)이고, 페이지 경로 규칙은 FR-286이다. (2026-11-30 추가. 같은 날 변경. 처음에는 "블로그 레포는 점검 화면 HTML을 한국어와 영어 두 파일로 낸다"였다. 점검 화면 HTML은 seren-infra가 갖기로 했다. 7.1) | 설정 파일의 locale prefix 목록이 DR-1의 언어 둘(`/kr/`, `/en/`)과 같고, 빠진 것과 남는 것이 0개다. |
| FR-286 | 블로그는 점검 판정에 쓰는 페이지 경로 규칙을 seren-infra 공용 점검 Worker의 설정 형식으로 낸다. `/_next/`, `/data/`, `/og/`, `/static/`, 피드, 사이트맵, RSC 요청은 페이지가 아니다. (2026-11-30 추가. 같은 날 변경. 처음에는 "화면 주소와 화면이 아닌 주소를 가르는 경로 규칙 … FR-236이 쓰는 규칙이다"였다. FR-236은 seren-infra로 옮겼다) | 규칙 파일로 표본 주소를 판별하면 `/data/`, 피드, 사이트맵, `/_next/`, `/og/`, `/static/`, RSC 요청이 전부 "페이지 아님"이고 홈과 글 주소가 "페이지"다. |
| FR-287 | 블로그가 요구하는 Cloudflare Cache Rule과 Redirect 규칙은 레포의 목록 파일 하나에 있고, 블로그 hostname에 걸린 규칙이 그 목록과 같다. (2026-11-30 추가) | Cloudflare API로 받은 블로그 hostname의 Cache Rule·Redirect를 목록 파일과 대조해 다른 것이 0개다. |
