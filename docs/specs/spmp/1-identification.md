## 1. 프로젝트 식별

kibotos.dev는 컴퓨터공학 학습 글과 개발·프로젝트 기록을 한국어 원본과 영어 번역본으로 싣는 개인 기술 블로그다. 이 프로젝트는 블로그를 오픈소스 블로그 스타터 없이 새로 만들고, 화면을 옛날 데스크톱 OS 풍의 창 UI(바탕화면, 창 관리자, 작업 표시줄, 시작 메뉴)와 양떼목장 낮·밤 바탕 장면으로 바꾸며, 호스팅을 Vercel에서 개인 노트북 서버로 옮긴다. 옛 블로그는 archive.kibotos.dev로 남긴다.

| 항목 | 내용 |
| --- | --- |
| 이름 | kibotos.dev (새 블로그), archive.kibotos.dev (옛 블로그), 레포 `seren-wib/kibotos-blog` (public). 옛 레포 `seren-wib/vercel-blog`는 참고용이며 giscus 댓글 저장소로 계속 쓴다 |
| 개발자 | 블로그 주인 (글쓴이, 운영자 겸함) |
| 개발 | 개발자 1명(블로그 주인)과 Claude(AI 코딩 에이전트) |
| 유형 | 정적 생성 위주의 웹 사이트. 서버 DB 없음. 외부 연동: giscus(GitHub Discussions), Google AdSense, Google Search Console, CDN, Google Drive(콘텐츠 백업), Cloudflare Workers(점검 화면), Google Cloud(장애 대비 노드), Google Analytics 4(동의한 방문자의 방문 통계) (2026-11-29 변경. 뒤의 셋을 더했다. Google Cloud는 이전에는 "자원이 모자랄 때의 노드"라고 적었다) |
| 마감 | 정하지 않음 (8.2 미결) |
| 배경 | 아래 표 |

| 날짜 | 경위 |
| --- | --- |
| 2026-11-28 | 용어사전(용어 2,801개, 글 안 링크 31,556개) 작업이 옛 레포 PR #181로 머지됐다 |
| 2026-11-28 | Vercel에서 Deployment Storage 10 GB 초과 알림을 받았다. 사이트는 200으로 살아 있었다 |
| 2026-11-28 | 개발자가 노트북 셀프 호스팅으로 블로그를 갈아엎기로 했다. 노트북에는 Ubuntu Server 26.04.1을 새로 설치하고 원격 접속, 방화벽, 덮개·충전 설정을 마쳤다 |
| 2026-11-28 | 스타터(tailwind-nextjs-starter-blog v2.4.0)를 버리고 새 레포로 옮기기로 했다. 레포 이름 `kibotos-blog`, public으로 정했다 |
| 2026-11-28 ~ 29 | Claude Design으로 UI 시안을 만들었다. artboard 24개, 결정 50여 건 |
| 2026-11-29 | 레포를 만들고 문서(SPMP → SRS → SDD)부터 쓰기로 했다 |
| 2026-11-29 | 개발자가 UI 디자인을 확정했다 (캔버스 v49, artboard 24개). 바탕은 양떼목장 낮·밤 도트 그림이다 |

옛 블로그 규모 (2026-11-29, 옛 레포 `2af8e38` 기준 실측):

| 항목 | 값 |
| --- | --- |
| 글 mdx | KR 105편, EN 104편 |
| 상위 카테고리 | 4개 (cs-fundamentals, dev, hackathon, side-projects) |
| 용어사전 | `data/glossary/*.jsonl` 2,801줄 |
| 이미지 | `public/static/images` 파일 571개, 32 MB. 본문 이미지 참조는 전부 `/static/images/...` 루트 경로 |
| 리다이렉트 | `data/redirects.js` 규칙 176개 (2026-11-29 변경. 이전에는 30개라고 적었다. `source:`가 적힌 줄만 센 값이었고, 내보내는 규칙을 세면 176개다) |
| 사이트맵 | URL 279개, 무작위 25개 전부 200 (2026-11-29 측정) |
| 앱 코드 | `app`, `components`, `layouts`, `lib`, `scripts`의 ts·tsx·js·mjs 5,061줄 |
