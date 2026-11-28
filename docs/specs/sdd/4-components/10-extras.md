### 4.10 부가 화면 (2차) (FR-142 ~ FR-149)

| 항목 | 내용 |
| --- | --- |
| 책임 | 공지사항, 부팅 화면, 우클릭 메뉴, NEW! 표시, 공유 카드 이미지, 광고 단위. 2차 범위다 |
| 제공 인터페이스 | 2차 상세화 때 정한다. FR-142 ~ FR-149 |
| 의존 | 창 관리자, 셸, 글 찾기와 읽기, 콘텐츠 파이프라인 |
| 구현 모듈 | `src/features/notices/`, `src/shell/BootScreen.tsx`, `ContextMenu.tsx`, `src/features/post/AdSlot.tsx`, `scripts/generate-og-images.ts` (전부 예정) |

2차는 시나리오 수준이다. 여기에는 1차 설계가 2차를 막지 않게 잡아 둔 자리만 적는다. 2차 구현 전에 기능마다 소절을 채운다.

| 기능 | 1차 설계에 잡아 둔 자리 | FR |
| --- | --- | --- |
| 공지사항 창 | 창 종류에 `notices`를 더하면 된다. 작업 표시줄, 시작 메뉴, 트레이가 창 관리자의 `open`을 부른다. 공지를 어디에 쓰는지는 미결이다 (SRS 7.2) | FR-142 |
| 안 읽은 공지 표시 | 읽은 공지 id를 localStorage에 둔다 (DR-12) | FR-143 |
| 부팅 화면 | 셸 위에 덮는 client component. sessionStorage에 본 표시를 둔다. 서버 HTML의 본문을 가리지만 지우지 않는다 | FR-144 |
| 우클릭 메뉴 | `DropdownMenu`의 메뉴 그리기를 다시 쓴다. 항목은 전부 이미 있는 action이다 | FR-145, FR-146 |
| NEW! 표시 | `PostMeta.date`와 방문자 기기의 오늘 날짜를 브라우저에서 비교한다 (DR-10) | FR-147 |
| 공유 카드 이미지 | 빌드 전 단계에 생성 script를 더하고 `pageMetadata`의 `og:image`를 글마다 다른 파일로 바꾼다 | FR-148 |
| 광고 단위 | 글 창 본문 안과 끝의 자리. CSP에 AdSense 출처를 더해야 한다 (9절). 광고는 창 틀 없이 "광고" 표시와 함께 그린다 (DR-14) | FR-149 |
