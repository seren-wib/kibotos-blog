# kibotos-blog 테스트 계획서 (STP)

작성일 2026-11-29. kibotos.dev 새 블로그의 요구사항(SRS FR-1 ~ FR-287, NFR-1 ~ NFR-45(2026-11-30 변경. 이전에는 NFR-44까지). 삭제됐거나 seren-infra로 옮긴 것은 1.5에 있다)을 어떤 테스트로 확인하는지 적는다. (2026-11-30 변경. 이전에는 "FR-1 ~ FR-271, NFR-1 ~ NFR-38. 그중 FR-227은 삭제됐다"였다) 단위, 통합, 화면, 종단 테스트의 계획과 CI, 가짜만으로 확인할 수 없는 것의 리허설, 인수 체크리스트를 다룬다. 블로그는 코드와 콘텐츠를 넣은 container image로 빌드되고 seren-infra cluster에서 돈다 (SDD 4.9). 이 문서는 블로그 주소, 블로그 image, 블로그 레포에서 잴 수 있는 것만 시험한다. cluster, 노드, Tunnel, 공용 점검 Worker, 백업 실행처럼 seren-infra가 갖는 동작은 seren-infra STP가 본다. (2026-11-30 추가. 이전에는 노트북 서버와 장애 대비 노드의 배포 명령을 이 문서가 시험했다) 차수를 나누지 않는다 (SPMP 8.1). 요구사항 전부를 같은 깊이로 적고, 코드가 들어가는 순서와 DNS 전환 조건만 SPMP 3의 구현 순서 표를 따른다. 아직 구현 코드가 없어서 이 문서의 테스트는 전부 계획이고, 통과한 수와 잰 값은 하나도 없다. 테스트 이름은 요구사항 ID로 시작한다. 이 문서가 확정되면 레포 문서(README, CONTRIBUTING)를 쓰고 구현으로 넘어간다.

Google Docs: https://docs.google.com/document/d/1I7U5xtAFeGdcPRjb9XBt7a6Dtrs7OIq6B3KqWQfnKGU/edit

| 파일 | 내용 | ID |
| --- | --- | --- |
| [1-strategy.md](1-strategy.md) | 테스트 전략 | |
| [2-unit.md](2-unit.md) | 단위 테스트 | |
| [3-integration.md](3-integration.md) | 통합 테스트 (빌드 파이프라인, 빌드 Job script, container image, contract 대조) (2026-11-30 변경. 이전에는 "빌드 파이프라인, 배포 명령") | |
| [4-screen.md](4-screen.md) | 화면 테스트 | |
| [5-e2e.md](5-e2e.md) | 종단 테스트 (UC-1 ~ UC-15. UC-14는 삭제됐다) | |
| [6-scenarios/](6-scenarios/README.md) | 다음 차수 테스트 (차수가 없다. 구현 PR이 테스트 행을 더하는 자리) | |
| [7-ci.md](7-ci.md) | CI | |
| [8-rehearsal.md](8-rehearsal.md) | 리허설 | |
| [9-acceptance.md](9-acceptance.md) | 인수 체크리스트 | |

이 문서는 새 ID를 만들지 않는다. SRS의 ID(FR, NFR, DR, UC)를 가리킬 뿐이라 ID 열이 비어 있다. 요구사항 ID가 이 문서 어디에 있는지는 `grep -rn "FR-12" docs/specs/stp`로 찾는다. 블로그에 남은 모든 FR과 NFR은 테스트 행이나 리허설 행에 한 번 이상 나온다. 스크립트로 대조한 결과는 1-strategy.md의 1.5에 있다. (2026-11-30 변경. 이전에는 "삭제된 것을 뺀 모든 FR(270개)과 NFR(38개)", 대조 날짜 2026-11-29였다)
