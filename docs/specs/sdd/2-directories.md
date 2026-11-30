## 2. 디렉터리 구조

### 2.1 레포

```
kibotos-blog/
  src/
    app/
      global-not-found.tsx              # [locale] 밖 주소(점이 든 경로)의 404
      [locale]/
        layout.tsx                      # 셸. children과 @window 슬롯을 창 관리자에 넘긴다
        page.tsx                        # 홈
        not-found.tsx                   # 404 오류 대화상자 (FR-114)
        [...rest]/page.tsx              # 어느 route에도 안 맞는 주소에서 notFound()를 부른다
        blog/[parent]/page.tsx                        # 상위 카테고리 주소로 직접 들어왔을 때
        blog/[parent]/[category]/page.tsx             # 카테고리 주소로 직접 들어왔을 때
        blog/[parent]/[category]/[slug]/page.tsx      # 글 주소로 직접 들어왔을 때
        @window/                        # 셸 안에서 열 때 가로채는 route (intercepting route)
          default.tsx
          (.)blog/[parent]/page.tsx
          (.)blog/[parent]/[category]/page.tsx
          (.)blog/[parent]/[category]/[slug]/page.tsx
        posts/ glossary/ about/ rss/ search/ notices/ privacy/ playground/[[...lang]]/
                                        # 도구 창 주소. 직접 들어오는 경우에만 서버가 준다
    windows/        # 창 관리자: reducer, 창 틀, route 창 등록, 주소 동기화
    shell/          # 상단바, 바탕화면 아이콘, 작업 표시줄, 시작 메뉴, 트레이
    scene/          # 바탕 장면: 낮·밤 그림 위 Canvas 빛 효과 (2026-11-29 추가)
    features/       # 창마다 폴더 하나: latest, posts, folder, post, glossary, search, rss, profile, playground, states, notices, info, privacy (공용 등록 views.ts 포함, 2026-12-01 추가)
    content/        # 콘텐츠 폴더 읽기: 글, frontmatter 검사, mdx 컴파일, 용어사전, 카테고리 트리
    seo/            # metadata, canonical, hreflang, JSON-LD
    redirects/      # 옛 주소 규칙 표 (옛 블로그 data/redirects.js에서 옮긴 것)
    i18n/           # 화면 문자열 사전 kr, en
    styles/         # 디자인 토큰(CSS custom property), 전역 CSS
    data/           # 프로필 내용, 플레이그라운드 예시 코드, 사이트 설정, 개인정보처리방침 문안과 수집하는 데이터 목록
    proxy.ts        # / 의 언어 redirect, 언어 접두사와 끝 슬래시를 한 번에 고치는 redirect
    maintenance/    # 점검 판정 설정(locale prefix, 페이지 경로 규칙). seren-infra 공용 점검 Worker에 넘긴다 (2026-11-30 추가, 4.12)
  scripts/          # 빌드 전 단계: 콘텐츠 검사, 정적 데이터 파일·피드·사이트맵·공유 카드 이미지 생성, 이미지 폴더 복사(2026-11-30 변경. 이전에는 연결). 레포 검사 스크립트(check-test-names, check-trace, check-strings, check-assets, check-repo, check-collected)도 여기 둔다 (2026-11-29 추가, STP 3.8). seren-infra 레포와 대조하는 check-contract(4.9.11), Cloudflare 규칙과 대조하는 check-edge(4.9.3), YAML 파서 yaml.ts(2026-12-01 추가)도 여기 있다 (2026-11-30 추가. 이전 목록에는 check-collected, check-contract, check-edge가 없었다)
  Dockerfile        # 블로그 image (2026-11-30 추가, 4.9.1)
  deploy/           # 빌드 Job이 도는 script(build/), 운영자 명령 build.sh, tools image, cache 비우기 script, edge 규칙 목록 cloudflare.yaml. hostname, 주소, 계정 ID는 들어가지 않는다. Kubernetes manifest는 seren-infra 레포 projects/kibotos-blog/에 있다 (4.9) (2026-11-30 변경. 이전에는 서버에서 도는 배포 명령과 systemd·nginx 설정 틀)
                    # (2026-11-30 뺌) workers/maintenance/: 점검 화면 Worker는 seren-infra 공용 Worker로 갔다
  public/           # 레포에 든 정적 파일: 글꼴, 바탕 장면 그림, 로고, 아이콘, 커서, favicon, static/giscus/(light.css, dark.css, 2026-12-01 추가), ads.txt, robots.txt, healthz.txt(2026-11-30 추가, 4.9.3). 플레이그라운드 실행 엔진은 빌드가 `node_modules`에서 복사한다 (2026-11-30 변경. 이전에는 레포에 든 파일 목록에 있었다. 4.6.4 (Claude Opus 5.5 결정, 2026-11-30))
  tests/            # 테스트. 이름은 요구사항 ID로 시작한다 (NFR-23)
    unit/ build/ deploy/ components/ screen/ e2e/   # 계층마다 폴더 하나 (2026-11-29 추가, STP 1.1). deploy/는 Dockerfile과 빌드 Job script의 테스트다 (2026-11-30 변경. 이전에는 배포 명령의 테스트)
    fixtures/content/   # 테스트용 콘텐츠 폴더 (NFR-25)
    fixtures/legacy/    # 옛 블로그에서 옮긴 대조용 파일: ads.txt 사본, redirect 표본 주소 표 (2026-11-29 추가)
  tools/rehearsal/  # 리허설 도구 (2026-11-29 추가, STP 8)
  .github/workflows/ci.yml   # CI (2026-11-29 추가, STP 7). docs-sync.yml은 문서 빌드
  spikes/           # 설계 전 스파이크 코드. 본 코드가 import하지 않는다
  docs/specs/       # 단계 문서
  docs/images/      # 시스템 아키텍처 그림
  docs/assets.md    # 그림, 글꼴, 커서의 출처와 라이선스 목록 (NFR-22)
  next.config.ts    # trailingSlash, 응답 헤더(CSP 포함), 옛 주소 redirect
```

시안에서 옮겨 온 자산은 다음 자리에 둔다 (2026-11-29 추가. 2026-12-01 변경. PR #42·#71·#105에서 레포로 옮기고 `docs/assets.md`에 출처와 라이선스를 적었다. 이전에는 "지금은 전부 UI 시안 캔버스 안에만 있어서, 구현의 첫 작업이 이 파일들을 옮기고"라고 적었다) (NFR-22).

| 자산 | 자리 | 비고 |
| --- | --- | --- |
| 바탕 장면 그림 2장 (낮, 밤, 160×90 PNG) | `public/scene/day.png`, `night.png` | kibotos-blog 소유자가 제공한 그림, MIT (DR-13) (2026-11-30 변경. 이전에는 "직접 그린 그림") |
| 로고 PNG (투명 배경) | `public/logo.png` | favicon은 이 그림에서 뽑는다 (FR-169). 다크 화면에서는 CSS로 반전한다 |
| 커서 3개 (화살표, 손가락, 모래시계) | `public/cursors/` | 직접 그린 SVG. hotspot은 손가락 11 0, 모래시계 16 16 (FR-184, FR-185, FR-113) |
| Galmuri11 woff2 2개 (400, 700 ~ 900) | `public/fonts/` | npm `galmuri` 2.40.3, OFL |
| DotGothic16 woff2 | `public/fonts/` | OFL. Google Fonts에서 받지 않는다 (12.1) |
| "AI 생성" 칩의 로봇 그림 같은 작은 아이콘 | 컴포넌트 안 inline SVG | 직접 그린 것 |
| 바탕화면 아이콘 5종(최신 글, 용어사전, 플레이그라운드, 프로필, 카테고리 폴더), 폴더 창의 큰 폴더 아이콘과 16px 파일 아이콘 | `public/icons/` (`latest.svg`, `glossary.svg`, `playground.svg`, `profile.svg`, `folder.svg`, `folder-large.svg`, `file.svg`) | 직접 그린 SVG 도트 그림(`rect`만, `shape-rendering="crispEdges"`, 토큰 색). 바탕화면 아이콘은 `DesktopIcon`의 `<img>`, 폴더 창 아이콘은 `folder.css`의 배경 그림이다. `profile.svg`는 프로필 창 제목 막대 아이콘으로 쓰고, 바탕화면 프로필 아이콘은 v50 시안에 맞춰 액자 상자 안의 `/logo.png`(36×44, 다크 모드 반전)를 쓴다 (2026-12-01 변경, PR #105. 이전에는 "프로필 아이콘은 시안처럼 로고 PNG를 넣지 않고 졸라맨을 도트로 새로 찍었다"였다) (2026-11-30 추가, Claude Opus 5.5 결정, 개발자 위임) |

빌드가 `public/` 아래에 만드는 것(`data/`, `feed.xml`, `en/feed.xml`, `tags/`, `en/tags/`, `sitemap.xml`, `og/`, `static/images` 복사본, `static/playground/` 엔진 복사본)은 git에 넣지 않는다. (2026-11-30 변경. `static/playground/`를 더했다 (Claude Opus 5.5 결정, 2026-11-30)) (2026-11-30 변경. 이전에는 `static/images` 연결) (2026-11-29 변경. `og/`를 더했다)

### 2.2 콘텐츠 폴더

레포 밖에 있고 환경 변수 `CONTENT_DIR`이 가리킨다. cluster에서는 콘텐츠 노드의 디스크에 있고, 빌드 Job이 콘텐츠 PVC로 읽기 전용 mount한다 (2026-11-30 추가, 4.9.2, FR-282). `tests/fixtures/content/`가 같은 구조다.

```
<CONTENT_DIR>/
  blog/<locale>/<parent>/<category>/<file>.mdx   # 글 (FR-135)
  glossary/<letter>.jsonl                        # 용어사전. letter는 0-9, a ~ z (FR-137)
  images/...                                     # 글 이미지. /static/images/... 로 나간다 (FR-66)
  notices/<locale>/<file>.mdx                    # 공지 (FR-204, 2026-11-29 추가)
  category-tree.json                             # 상위 카테고리 이름, 카테고리 순서와 표시 이름 (FR-140)
```

### 2.3 서버

(삭제, 2026-11-30, 서버의 배포 루트가 없어졌다) 이전에는 노트북 서버의 배포 루트(`repo/`, `releases/<시각>/`, `current`, `env`, `og-cache/`, `nodes`, `backup-last-success`)와 "release는 최근 3개만 남긴다"를 적었다. 바뀐 자리는 다음과 같다.

| 이전 | 지금 |
| --- | --- |
| `repo/`, `releases/<시각>/`, `current` | 빌드 Job이 `main`을 clone하고, 결과는 GHCR의 image다 (4.9.2). image 안 구조는 4.9.1 |
| `env` | ConfigMap과 SOPS Secret (10절) |
| `og-cache/` | 공유 카드 cache PVC (6.7, 10절) |
| `nodes` | 없음 (노드 명령 삭제) |
| `backup-last-success` | seren-infra 콘텐츠 백업의 metric (4.9.7) |
| release 3개 보존 | GHCR image를 지우지 않는다 (4.9.10) |
