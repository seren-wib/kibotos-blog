# kibotos-blog 요구사항 명세서 (SRS)

작성일 2026-11-29. kibotos.dev 새 블로그가 방문자, 검색 엔진, RSS 리더, 글쓴이에게 해야 하는 일을 적는다. 근거는 UI 시안(Claude Design 캔버스, `canvas.json` 기준 artboard 24개)과 UI 결정 기록, 옛 블로그의 콘텐츠 경로·URL 구조·리다이렉트 규칙이다. 요구사항은 전부 테스트로 확인할 수 있는 수준까지 적는다 (2026-11-29 변경. 이전에는 1차는 테스트 수준, 2차는 시나리오 수준으로 적고 2차 구현 전에 채운다고 적었다). 요구사항에는 ID가 붙고, 테스트 이름과 PR 본문이 그 ID를 적는다. 2026-11-30에 블로그를 seren-infra Kubernetes cluster 위의 container image로 옮기면서 노드 요구사항을 지우고 빌드와 배포(3.14), 인프라 contract(3.15)를 더했다. 이 문서가 확정되면 SDD로 넘어간다.

Google Docs: https://docs.google.com/document/d/1D5EEoFr6ZUjY8jRJk0_8EtbeXLbSW8P_okpRbuqF598/edit

| 파일 | 내용 | ID |
| --- | --- | --- |
| [1-overview.md](1-overview.md) | 개요 | |
| [2-domain.md](2-domain.md) | 도메인 요구사항 | DR-1 ~ DR-17 |
| [3-functional/](3-functional/README.md) | 기능 요구사항 | FR-1 ~ FR-287 |
| [4-nonfunctional.md](4-nonfunctional.md) | 비기능 요구사항 | NFR-1 ~ NFR-45 |
| [5-use-cases.md](5-use-cases.md) | 사용사례 | UC-1 ~ UC-15 |
| [6-interfaces.md](6-interfaces.md) | 외부 인터페이스 | |
| [7-decisions.md](7-decisions.md) | 확정과 미결 | |
