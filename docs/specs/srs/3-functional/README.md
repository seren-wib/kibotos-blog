## 3. 기능 요구사항

FR 하나에 기능 하나를 적는다. 검증은 테스트가 확인하는 관찰 가능한 결과다. "fixture"는 레포에 넣은 테스트용 콘텐츠를 뜻한다. FR-150부터 FR-175까지는 2026-11-29 리뷰에서 나누거나 더한 것이고, FR-176부터는 같은 날 확정된 UI 디자인을 반영해 더한 것이다. FR-272부터는 2026-11-30 블로그를 Kubernetes cluster 위의 container image로 옮기면서 더한 것이다. ID를 다시 매기지 않아 영역별 범위가 이어지지 않는다.

| 파일 | 영역 | ID 범위 |
| --- | --- | --- |
| [1-shell.md](1-shell.md) | 셸 (상단바, 아이콘, 작업 표시줄, 시작 메뉴, 바탕 장면, 커서) | FR-1 ~ FR-20, FR-150, FR-176 ~ FR-185 |
| [2-windows.md](2-windows.md) | 창 관리자 | FR-21 ~ FR-35, FR-151 ~ FR-152 |
| [3-posts.md](3-posts.md) | 글 찾기와 읽기 | FR-36 ~ FR-73, FR-153 ~ FR-157, FR-173 ~ FR-174, FR-186 ~ FR-187 |
| [4-glossary.md](4-glossary.md) | 용어사전 | FR-74 ~ FR-81 |
| [5-search.md](5-search.md) | 검색 | FR-82 ~ FR-91 |
| [6-tools.md](6-tools.md) | 도구 창 (RSS 구독, 프로필, 플레이그라운드) | FR-92 ~ FR-101, FR-158 ~ FR-161 |
| [7-locale-theme.md](7-locale-theme.md) | 언어와 화면 모드 | FR-102 ~ FR-111, FR-188 |
| [8-states.md](8-states.md) | 상태 화면 (로딩, 404) | FR-112 ~ FR-116 |
| [9-seo.md](9-seo.md) | 주소와 검색 색인 | FR-117 ~ FR-134, FR-162 ~ FR-169, FR-172, FR-175 |
| [10-content.md](10-content.md) | 콘텐츠 읽기와 반영 | FR-135 ~ FR-141, FR-170 ~ FR-171 |
| [11-extras.md](11-extras.md) | 부가 화면 (공지, 부팅, 우클릭, NEW!, 달토끼, 공유 카드, 광고) | FR-142 ~ FR-149, FR-189 ~ FR-231, FR-242 ~ FR-247, FR-269 |
| [12-operations.md](12-operations.md) | 점검 화면의 블로그 쪽 동작 (2026-11-30 변경. 이전에는 "점검 화면과 노드", FR-232 ~ FR-241, FR-248이었다. FR-238 ~ FR-241은 지웠고 FR-232 ~ FR-236은 seren-infra로 옮겼다) | FR-232 ~ FR-237, FR-248 |
| [13-privacy.md](13-privacy.md) | 개인정보처리방침과 동의 (2026-11-29 추가) | FR-249 ~ FR-268, FR-270 ~ FR-271 |
| [14-build.md](14-build.md) | 빌드와 배포 (2026-11-30 추가) | FR-272 ~ FR-278 |
| [15-contract.md](15-contract.md) | 인프라 contract (2026-11-30 추가) | FR-279 ~ FR-287 |

(2026-11-29 변경. 이전에는 이 표에 차수 열이 있어 3.1 ~ 3.10이 1차, 3.11이 2차였고, 파일마다 제목에 차수를 적었다. 차수를 없앴다 (SPMP 8.1). 같은 날 3.11을 FR 하나에 기능 하나로 나눠 FR-191 ~ FR-231을 더하고, 3.12를 새로 만들어 FR-232 ~ FR-241을 더했다. 리뷰 뒤 FR-212, FR-224, FR-234를 더 나눠 FR-242 ~ FR-248을 더했다.)
