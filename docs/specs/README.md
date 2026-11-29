# kibotos-blog 문서

<!-- 세션은 이 파일부터 읽고, 필요한 파일만 연다. ID는 grep -rn "FR-12" docs/specs. -->

Drive 폴더: 내 드라이브/projects-docs/kibotos-blog

| 문서 | 폴더 | Google Docs | ID 범위 |
| --- | --- | --- | --- |
| 프로젝트 계획서 (SPMP) | [spmp/](spmp/README.md) | [Docs](https://docs.google.com/document/d/1m9eR4DhTkcXC1gjzsPs-suaxfHR0Sb60t4S62uwZ-is/edit) | |
| 요구사항 명세서 (SRS) | [srs/](srs/README.md) | [Docs](https://docs.google.com/document/d/1D5EEoFr6ZUjY8jRJk0_8EtbeXLbSW8P_okpRbuqF598/edit) | DR-1 ~ DR-17, FR-1 ~ FR-271, NFR-1 ~ NFR-38, UC-1 ~ UC-15 |
| 설계 명세서 (SDD) | [sdd/](sdd/README.md) | [Docs](https://docs.google.com/document/d/1CYnQbXI76uFgWS78zEQe4WORBfv0TXeOI2Ect4DWRdk/edit) | SCR-01 ~ SCR-20 |
| 테스트 계획서 (STP) | [stp/](stp/README.md) | [Docs](https://docs.google.com/document/d/1I7U5xtAFeGdcPRjb9XBt7a6Dtrs7OIq6B3KqWQfnKGU/edit) | |
| 설치 계획서 (SIP) | [sip/](sip/README.md) | [Docs](https://docs.google.com/document/d/1r9tPsLscWNZ7CCRKhlawuGNTiRt9_s6_bfpEFPW1_YA/edit) | |

스파이크 코드: `spikes/window-routes/`, `spikes/server-exposure/`, `spikes/maintenance-worker/`, `spikes/tunnel-replica/` (SDD 3절). (2026-11-29 변경. 이전에는 뒤의 둘이 돌리기 전이라 아직 없다고 적었다)

역할 이름: 결정하고 확인하는 사람은 "개발자", 같이 설계하고 쓰는 AI 코딩 에이전트는 "Claude"다. 결정 기록의 표기는 "(개발자 결정)", "(협의 결정)", "(Claude 결정, 개발자 위임)", "(Claude 제안, 협의 전)" 넷이다. Claude가 들어간 표기에는 그 결정을 한 모델 이름을 붙인다. 예를 들어 "(Claude Opus 5.5 결정, 개발자 위임)", "(Claude Sonnet 5.5 제안, 협의 전)"이다. 모델 이름이 없는 옛 표기는 그대로 둔다 (2026-11-29, SPMP 8.1). (2026-11-29 변경. 이전에는 모델 이름 없이 네 가지 표기만 적었다)
