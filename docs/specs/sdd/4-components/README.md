## 4. 컴포넌트 설계

부품마다 파일 하나다. 머리말 표의 "의존"은 다른 부품의 이름이다. 블로그 Pod가 받는 쓰기 요청이 없어 "경로, 입력, 처리, 응답, 오류" 다섯 줄은 주소나 사용자 조작 하나에 대한 것으로 읽는다. 클래스와 함수 명세는 5절에 있다.

| 파일 | 부품 | FR |
| --- | --- | --- |
| [1-window-manager.md](1-window-manager.md) | 창 관리자 | FR-21 ~ FR-35, FR-151 ~ FR-152, FR-112 ~ FR-116 |
| [2-shell.md](2-shell.md) | 셸 | FR-1 ~ FR-20, FR-150, FR-102 ~ FR-111, FR-176 ~ FR-177, FR-184 ~ FR-185, FR-188, FR-288 ~ FR-291 |
| [3-posts.md](3-posts.md) | 글 찾기와 읽기 | FR-36 ~ FR-73, FR-153 ~ FR-157, FR-173 ~ FR-174, FR-186 ~ FR-187 |
| [4-glossary.md](4-glossary.md) | 용어사전 | FR-74 ~ FR-81 |
| [5-search.md](5-search.md) | 검색 | FR-82 ~ FR-91 |
| [6-tools.md](6-tools.md) | 도구 창 | FR-92 ~ FR-101, FR-158 ~ FR-161 |
| [7-content.md](7-content.md) | 콘텐츠 파이프라인 | FR-135 ~ FR-140, FR-170 ~ FR-171 |
| [8-routing-seo.md](8-routing-seo.md) | 주소와 검색 색인 | FR-117 ~ FR-134, FR-162 ~ FR-169, FR-172, FR-175 |
| [9-deploy.md](9-deploy.md) | 빌드와 edge (2026-11-30 변경. 이전에는 "배포와 edge, 노드", FR-141, FR-172, FR-238 ~ FR-241이었다) | FR-141, FR-172, FR-272 ~ FR-284, FR-287 |
| [10-extras.md](10-extras.md) | 부가 화면 (2026-11-29 변경. 이전에는 "부가 화면 (2차)", FR-142 ~ FR-149, FR-189 ~ FR-190이었다) | FR-142 ~ FR-149, FR-190 ~ FR-221, FR-224 ~ FR-231, FR-242 ~ FR-247, FR-249 ~ FR-271 |
| [11-backdrop.md](11-backdrop.md) | 바탕 장면, 달토끼 | FR-178 ~ FR-183, FR-189, FR-222, FR-223 |
| [12-maintenance.md](12-maintenance.md) | 점검 판정 설정 (2026-11-29 추가. 2026-11-30 변경. 이전에는 "점검 화면", FR-232 ~ FR-237, FR-248이었다) | FR-237, FR-248, FR-285, FR-286 |
