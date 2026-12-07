# kibotos-blog 문서

<!-- 세션은 이 파일부터 읽고, 필요한 파일만 연다. ID는 grep -rn "FR-12" docs/specs. -->

Drive 폴더: 내 드라이브/projects-docs/kibotos-blog

| 문서 | 폴더 | Google Docs | ID 범위 |
| --- | --- | --- | --- |
| 프로젝트 계획서 (SPMP) | [spmp/](spmp/README.md) | [Docs](https://docs.google.com/document/d/1m9eR4DhTkcXC1gjzsPs-suaxfHR0Sb60t4S62uwZ-is/edit) | |
| 요구사항 명세서 (SRS) | [srs/](srs/README.md) | [Docs](https://docs.google.com/document/d/1D5EEoFr6ZUjY8jRJk0_8EtbeXLbSW8P_okpRbuqF598/edit) | DR-1 ~ DR-17, FR-1 ~ FR-292, NFR-1 ~ NFR-46, UC-1 ~ UC-15 (2026-12-07 변경. 이전에는 FR-291까지. 2026-12-02 변경. 이전에는 FR-287, NFR-45까지. 2026-11-30 변경. 그 전에는 FR-271, NFR-38까지. 삭제됐거나 seren-infra로 옮긴 ID는 STP 1.5에 있다) |
| 설계 명세서 (SDD) | [sdd/](sdd/README.md) | [Docs](https://docs.google.com/document/d/1CYnQbXI76uFgWS78zEQe4WORBfv0TXeOI2Ect4DWRdk/edit) | SCR-01 ~ SCR-20 |
| 테스트 계획서 (STP) | [stp/](stp/README.md) | [Docs](https://docs.google.com/document/d/1I7U5xtAFeGdcPRjb9XBt7a6Dtrs7OIq6B3KqWQfnKGU/edit) | |
| 설치 계획서 (SIP) | [sip/](sip/README.md) | [Docs](https://docs.google.com/document/d/1r9tPsLscWNZ7CCRKhlawuGNTiRt9_s6_bfpEFPW1_YA/edit) | |

스파이크 코드: `spikes/window-routes/`, `spikes/server-exposure/`, `spikes/maintenance-worker/`, `spikes/tunnel-replica/` (SDD 3절). (2026-11-29 변경. 이전에는 뒤의 둘이 돌리기 전이라 아직 없다고 적었다)

역할 이름: 결정하고 확인하는 사람은 "개발자", 같이 설계하고 쓰는 AI 코딩 에이전트는 "Claude"다. 결정 기록의 표기는 "(개발자 결정)", "(협의 결정)", "(Claude 결정, 개발자 위임)", "(Claude 제안, 협의 전)" 넷이다. Claude가 들어간 표기에는 그 결정을 한 모델 이름을 붙인다. 예를 들어 "(Claude Opus 5.5 결정, 개발자 위임)", "(Claude Sonnet 5.5 제안, 협의 전)"이다. 모델 이름이 없는 옛 표기는 그대로 둔다 (2026-11-29, SPMP 8.1). (2026-11-29 변경. 이전에는 모델 이름 없이 네 가지 표기만 적었다)

## 주제별 위치 (2026-11-30 추가)

2026-11-30에 배포를 seren-infra Kubernetes cluster 위의 container image로 바꿨다. cluster, 노드, Tunnel, Gateway, Argo CD, 콘텐츠 백업 실행, 공용 점검 Worker는 seren-infra 레포(`seren-wib/seren-infra`)의 문서가 정하고, 이 문서들은 블로그 쪽만 적는다.

| 주제 | SRS | SDD | STP | SIP |
| --- | --- | --- | --- | --- |
| 앱 (화면, 창, 콘텐츠, 주소, 개인정보) | 3.1 ~ 3.11, 3.13 | 4.1 ~ 4.8, 4.10, 4.11, 5, 7 | 2, 3, 4, 5 | |
| 빌드와 반영 (image, 빌드 Job, rollout, cache 비우기, 되돌리기) | 3.14 | 4.9.1 ~ 4.9.10, 11 | 3, 7, 8 | 2.1, 2.2, 3.3의 10 |
| 인프라 contract (seren-infra에 넘기는 값과 대조) | 3.15, NFR-39 ~ NFR-45 | 4.9.11, 10 | 3, 7, 8 | 2.6, 3.1, 3.2 |
| Cloudflare edge 규칙과 zone 필수 값 | FR-172, FR-287, NFR-43, NFR-45 | 4.9.3, 4.9.4 | 2, 8 | 3.3 |
| 점검 판정 설정 | FR-237, FR-248, FR-285, FR-286 | 4.12 | 2, 8 | 2.4 |
| 콘텐츠 백업 (대상과 동기화 전 검사) | NFR-27, FR-284 | 4.9.7 | 3, 8 | 3.4 |
| DNS 전환과 옛 블로그 | FR-130, NFR-21, NFR-28 | 11 | 8, 9 | 2.5, 3.6, 3.7 |
| 결정 기록 | 7 | 12 | | |
