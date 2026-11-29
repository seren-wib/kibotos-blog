### 3.15 인프라 contract

2026-11-30 추가. 블로그가 seren-infra cluster 위에서 지키는 조건과, 블로그가 seren-infra에 넘기는 설정이다. cluster를 설치하고 운영하는 사람은 블로그 앱 코드를 읽지 않고 이 절과 SDD 10만 본다. 값(port, 경로, label 이름, env 이름)은 SDD 10에 있고 여기에는 적지 않는다. Cloudflare zone 설정의 필수 값은 NFR-43이다.

| ID | 요구사항 | 검증 |
| --- | --- | --- |
| FR-279 | 블로그 container는 port 하나에서 HTTP를 받는다. (2026-11-30 추가) | image를 container로 띄워 그 port로 `/kr/`를 `curl`하면 200이고, container가 listen하는 port가 그것 하나다. |
| FR-280 | 블로그 container는 요청을 받을 준비가 끝난 뒤에만 health URL에 200을 준다. (2026-11-30 추가) | container 시작부터 1초 간격으로 health URL을 부르면 첫 200 전의 응답은 전부 200이 아니고, 첫 200 뒤 fixture 글 주소도 200이다. |
| FR-281 | 블로그 Pod와 빌드 Job이 받는 env와 Secret 이름은 SDD 10 표에 있는 것뿐이다. (2026-11-30 추가) | 블로그 Deployment와 빌드 Job manifest의 env·Secret 이름 집합과 SDD 10 표를 스크립트로 대조해 빠진 것과 남는 것이 0개다. |
| FR-282 | 빌드 Job은 콘텐츠 폴더 노드 label이 붙은 노드에서만 돌고, 콘텐츠 폴더를 읽기 전용으로 mount한다. (2026-11-30 추가) | Job manifest의 node affinity가 그 label이고 콘텐츠 volume이 `readOnly`다. Job 안에서 콘텐츠 폴더에 파일을 쓰면 실패한다. |
| FR-283 | 공유 카드 이미지 cache 폴더는 빌드 Job이 끝나도 지워지지 않는 자리에 있다. NFR-35의 전제다. (2026-11-30 추가) | 빌드 두 번 사이에 cache 폴더의 파일 수와 이름이 같다. |
| FR-284 | 콘텐츠 백업은 Drive로 동기화하기 전에 콘텐츠 폴더를 검사하고, 검사가 실패하면 동기화하지 않는다. 검사는 `category-tree.json`이 있고 `.mdx` 파일 수가 직전 성공 때의 절반 이상인지다. 백업을 돌리는 수단은 seren-infra 몫이고 검사 규칙은 블로그 몫이다. (2026-11-30 추가) | `.mdx`를 절반 넘게 지운 fixture 폴더로 백업을 돌리면 0이 아닌 코드로 끝나고 Drive 쪽 파일 수가 그대로다. |
| FR-285 | 블로그 레포는 점검 화면 HTML을 한국어와 영어 두 파일로, seren-infra 공용 점검 Worker의 설정 형식에 맞춰 낸다. FR-232와 FR-233이 말하는 화면의 원본이다. (2026-11-30 추가) | 빌드 산출물에 두 HTML이 있고, 각각 FR-232의 문구를 그 언어로 담으며 외부 파일 참조가 0개다(FR-235). |
| FR-286 | 블로그 레포는 화면 주소와 화면이 아닌 주소를 가르는 경로 규칙을 seren-infra 공용 점검 Worker의 설정 형식으로 낸다. FR-236이 쓰는 규칙이다. (2026-11-30 추가) | 규칙 파일로 표본 주소를 판별하면 `/data/`, 피드, 사이트맵, `/_next/`, `/og/`, `/static/`, RSC 요청이 전부 "화면 아님"이고 홈과 글 주소가 "화면"이다. |
| FR-287 | 블로그가 요구하는 Cloudflare Cache Rule과 Redirect 규칙은 레포의 목록 파일 하나에 있고, 블로그 hostname에 걸린 규칙이 그 목록과 같다. (2026-11-30 추가) | Cloudflare API로 받은 블로그 hostname의 Cache Rule·Redirect를 목록 파일과 대조해 다른 것이 0개다. |
