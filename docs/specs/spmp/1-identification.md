## 1. 프로젝트 식별

kibotos.dev는 컴퓨터공학 학습 글과 개발·프로젝트 기록을 한국어 원본과 영어 번역본으로 싣는 개인 기술 블로그다. 이 프로젝트는 블로그를 오픈소스 블로그 스타터 없이 새로 만들고, 화면을 옛날 데스크톱 OS 풍의 창 UI(바탕화면, 창 관리자, 작업 표시줄, 시작 메뉴)와 양떼목장 낮·밤 바탕 장면으로 바꾸며, 호스팅을 Vercel에서 개인 인프라로 옮긴다. 블로그는 코드와 콘텐츠를 함께 넣은 container image로 빌드되고, 인프라 레포 `seren-wib/seren-infra`가 운영하는 Kubernetes cluster(집에 둔 homelab 노드들. control plane도 집에 둔다)에서 돈다 (같은 날 변경. 이전에는 "GCP 서울 control plane, homelab worker 노드"였다). 옛 블로그는 archive.kibotos.dev로 남긴다. (2026-11-30 변경. 이전에는 "호스팅을 Vercel에서 개인 노트북 서버로 옮긴다"였다. 8.1)

| 항목 | 내용 |
| --- | --- |
| 이름 | kibotos.dev (새 블로그), archive.kibotos.dev (옛 블로그), 레포 `seren-wib/kibotos-blog` (public). 옛 레포 `seren-wib/vercel-blog`는 참고용이며 giscus 댓글 저장소로 계속 쓴다. 블로그가 올라가는 인프라는 `seren-wib/seren-infra` (public)가 맡는다 (2026-11-30 추가) |
| 개발자 | 블로그 주인 (글쓴이, 운영자 겸함) |
| 개발 | 개발자 1명(블로그 주인)과 Claude(AI 코딩 에이전트) |
| 유형 | 정적 생성 위주의 웹 사이트. 서버 DB 없음. 외부 연동: giscus(GitHub Discussions), Google AdSense, Google Search Console, CDN, Google Drive(콘텐츠 백업), Cloudflare Workers(seren-infra 공용 점검 Worker, 블로그는 점검 화면 HTML과 경로 규칙을 낸다), GitHub Container Registry(블로그 image), seren-infra Kubernetes cluster(배포 대상, contract는 SRS 3.15), Google Analytics 4(동의한 방문자의 방문 통계) (2026-11-29 변경. Drive, Workers, Google Cloud, GA4를 더했다) (2026-11-30 변경. 이전에는 Google Cloud(장애 대비 노드)가 있었고 Workers는 블로그의 점검 화면이었다. Google Cloud를 빼고 GHCR과 seren-infra cluster를 더했다. 8.1) |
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
| 2026-11-29 | 단계 문서 SPMP, SRS, SDD, STP, SIP가 노트북 서버 + Google Cloud 장애 대비 노드 구조로 머지됐다 (PR #22까지) |
| 2026-11-29 | 개발자가 인프라를 블로그 레포에서 떼어 public 레포 `seren-wib/seren-infra`로 옮기고, upstream Kubernetes(kubeadm) cluster로 바꾸기로 했다. control plane은 GCP 서울 VM 1대, worker는 homelab 노드다. 블로그는 콘텐츠까지 넣은 container image로 빌드한다 (8.1) |
| 2026-11-29 | 장애 대비 노드를 시험하던 GCP 프로젝트 `kibotos-blog`를 23:03 KST에 지웠다. 2026-12-29까지 복구할 수 있고, 체험 크레딧은 billing account에 남았다 |
| 2026-11-30 | 개발자가 control plane을 GCP에서 집으로 옮기기로 했다. 별도 미니 PC가 생기기 전까지는 첫 homelab 노드가 control plane과 worker를 같이 맡는다. GCP 체험 크레딧은 만료(2027-02-28)까지 cloud worker 실험에만 쓴다 (8.1) |
| 2026-11-30 | 단계 문서를 Kubernetes 구조로 다시 쓰기 시작했다. SPMP, SRS, SDD를 먼저 고치고 STP, SIP가 뒤따른다 |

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
