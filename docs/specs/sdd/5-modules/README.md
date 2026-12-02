## 5. 클래스·모듈 명세

코드 구조대로 모듈 폴더마다 파일 하나다. 처리 로직은 4절이 원본이라 다시 적지 않는다. 이 프로젝트에는 DB 모델, 뷰 클래스, 시리얼라이저가 없어서 템플릿의 "모델, 서비스 모듈, 뷰, 시리얼라이저"를 "타입, 모듈 함수, 컴포넌트"로 읽는다. 공개 함수는 소제목과 불릿 세 개(시그니처, 반환·예외, 요구사항), 내부 함수는 이름과 한 줄, 컴포넌트와 타입은 표 한 줄이다.

구현 PR마다 이 절과 코드의 `export` 이름을 스크립트로 대조하고, 빠진 것과 남는 것의 수를 PR 본문에 적는다. (2026-12-01 변경. 구현이 진행돼 이전의 "아직 코드가 없다"를 뺐다)

| 파일 | 모듈 | FR |
| --- | --- | --- |
| [1-content.md](1-content.md) | `src/content/`, `scripts/` | FR-135 ~ FR-140, FR-170, FR-171, FR-123 ~ FR-128 |
| [2-windows.md](2-windows.md) | `src/windows/` | FR-21 ~ FR-35, FR-151, FR-152 |
| [3-shell.md](3-shell.md) | `src/shell/`, `src/i18n/`, `src/scene/` | FR-1 ~ FR-20, FR-150, FR-102 ~ FR-111, FR-176 ~ FR-185, FR-188, FR-288 ~ FR-291 |
| [4-features.md](4-features.md) | `src/features/` | FR-36 ~ FR-101, FR-112 ~ FR-116, FR-153 ~ FR-161, FR-173, FR-174, FR-186, FR-187 |
| [5-routing.md](5-routing.md) | `src/app/`, `src/seo/`, `src/redirects/`, `src/proxy.ts` | FR-117 ~ FR-134, FR-162 ~ FR-169, FR-172, FR-175 |
| [6-extras.md](6-extras.md) | 부가 화면, 점검 화면, 빌드: `src/features/notices/`, `src/shell/`, `src/seo/og.ts`, `src/maintenance/`, `deploy/` (2026-11-29 추가. 2026-11-30 변경. 이전에는 "노드", `workers/maintenance/`였다) | FR-141, FR-142 ~ FR-149, FR-189 ~ FR-237, FR-242 ~ FR-271, FR-272 ~ FR-287 |
