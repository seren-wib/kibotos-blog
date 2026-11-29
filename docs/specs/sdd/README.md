# kibotos-blog 설계 명세서 (SDD)

작성일 2026-11-29. kibotos.dev 새 블로그를 어떤 부품으로 나누고, 부품이 어떻게 통신하며, 화면과 데이터와 배포를 어떻게 만드는지 적는다. 배포는 블로그 container image, 그 image를 만드는 빌드 Job, seren-infra cluster에 주는 workload contract 값이다. cluster 자체(노드, Tunnel, Gateway, Argo CD, 백업 실행, 공용 점검 Worker)는 seren-infra 레포의 SDD가 설계한다 (2026-11-30 추가). 요구사항은 SRS의 ID(DR, FR, NFR)로 가리킨다. 요구사항 전부(FR-1 ~ FR-287. 삭제된 FR-238 ~ FR-241 제외)를 구현할 수 있는 수준까지 적는다 (2026-11-30 변경. 이전에는 FR-1 ~ FR-271) (2026-11-29 변경. 이전에는 1차(FR-1 ~ FR-141, FR-150 ~ FR-188)는 구현할 수 있는 수준까지, 2차(FR-142 ~ FR-149, FR-189 ~ FR-190)는 부품과 화면 ID만 잡고 2차 구현 전에 채운다고 적었다). 스파이크 네 개의 결과가 3절에 있고, 코드는 `spikes/`에 있다. 그중 3.4(노드 둘)는 버린 구조의 스파이크라 기록으로만 남는다 (2026-11-30 추가). (2026-11-29 변경. 이전에는 "설계 전에 돌린 스파이크 두 개의 결과가 3절에 있고, 코드는 `spikes/`에 있다. 점검 화면과 노드 배포는 스파이크를 돌리기 전이라 3절에 질문만 있다"라고 적었다) 코드는 이 문서를 따른다. 둘이 어긋나면 같은 PR에서 한쪽을 고친다. 이 문서가 확정되면 STP로 넘어간다. (2026-11-30 추가) 개발자가 2026-11-30에 이 문서를 확정했다 (PR #39). 구현은 SPMP 3의 구현 순서대로 TDD로 한다. (2026-11-29 추가) STP는 같은 날 `docs/specs/stp/`에 썼고 머지했다 (PR #11). (2026-11-29 변경. 이전에는 "개발자 확인 전이다"라고 적었다) 테스트 도구 결정은 12.1에 있다.

Google Docs: https://docs.google.com/document/d/1CYnQbXI76uFgWS78zEQe4WORBfv0TXeOI2Ect4DWRdk/edit

| 파일 | 내용 | ID |
| --- | --- | --- |
| [1-architecture.md](1-architecture.md) | 아키텍처 | |
| [2-directories.md](2-directories.md) | 디렉터리 구조 | |
| [3-spikes.md](3-spikes.md) | 스파이크 | |
| [4-components/](4-components/README.md) | 컴포넌트 설계 | FR-1 ~ FR-287 |
| [5-modules/](5-modules/README.md) | 클래스·모듈 명세 | |
| [6-data-model.md](6-data-model.md) | 데이터 모델 | |
| [7-screens.md](7-screens.md) | 화면 설계 | SCR-01 ~ SCR-20 |
| [8-api.md](8-api.md) | API 설계 규칙 | |
| [9-security.md](9-security.md) | 보안과 개인정보 | |
| [10-environment.md](10-environment.md) | 환경과 시크릿 | |
| [11-deployment.md](11-deployment.md) | 배포 | |
| [12-rationale.md](12-rationale.md) | 설계 근거 | |
