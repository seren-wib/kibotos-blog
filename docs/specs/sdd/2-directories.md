## 2. 디렉터리 구조

### 2.1 레포

```
kibotos-blog/
  src/
    app/
      [locale]/
        layout.tsx                      # 셸. children과 @window 슬롯을 창 관리자에 넘긴다
        page.tsx                        # 홈
        not-found.tsx                   # 404 오류 대화상자 (FR-114)
        blog/[parent]/page.tsx                        # 상위 카테고리 주소로 직접 들어왔을 때
        blog/[parent]/[category]/page.tsx             # 카테고리 주소로 직접 들어왔을 때
        blog/[parent]/[category]/[slug]/page.tsx      # 글 주소로 직접 들어왔을 때
        @window/                        # 셸 안에서 열 때 가로채는 route (intercepting route)
          default.tsx
          (.)blog/[parent]/page.tsx
          (.)blog/[parent]/[category]/page.tsx
          (.)blog/[parent]/[category]/[slug]/page.tsx
        posts/ glossary/ about/ rss/ search/ playground/[[...lang]]/
                                        # 도구 창 주소. 직접 들어오는 경우에만 서버가 준다
    windows/        # 창 관리자: reducer, 창 틀, route 창 등록, 주소 동기화
    shell/          # 상단바, 바탕화면 아이콘, 작업 표시줄, 시작 메뉴, 트레이, 배경 장식
    features/       # 창마다 폴더 하나: latest, posts, folder, post, glossary, search, rss, profile, playground, states
    content/        # 콘텐츠 폴더 읽기: 글, frontmatter 검사, mdx 컴파일, 용어사전, 카테고리 트리
    seo/            # metadata, canonical, hreflang, JSON-LD
    redirects/      # 옛 주소 규칙 표 (옛 블로그 data/redirects.js에서 옮긴 것)
    i18n/           # 화면 문자열 사전 kr, en
    styles/         # 디자인 토큰(CSS custom property), 전역 CSS
    data/           # 프로필 내용, 플레이그라운드 예시 코드, 사이트 설정
    proxy.ts        # / 의 언어 redirect, 언어 접두사와 끝 슬래시를 한 번에 고치는 redirect
  scripts/          # 빌드 전 단계: 콘텐츠 검사, 정적 데이터 파일·피드·사이트맵 생성, 이미지 폴더 연결
  deploy/           # 서버에서 도는 배포 명령과 systemd·nginx 설정 틀 (호스트 이름과 주소는 들어가지 않는다)
  public/           # 레포에 든 정적 파일: 글꼴, 아이콘, 커서, favicon, ads.txt, robots.txt, 플레이그라운드 실행 엔진
  tests/            # 테스트. 이름은 요구사항 ID로 시작한다 (NFR-23)
    fixtures/content/   # 테스트용 콘텐츠 폴더 (NFR-25)
  spikes/           # 설계 전 스파이크 코드. 본 코드가 import하지 않는다
  docs/specs/       # 단계 문서
  docs/images/      # 시스템 아키텍처 그림
  docs/assets.md    # 그림, 글꼴, 커서의 출처와 라이선스 목록 (NFR-22)
  next.config.ts    # trailingSlash, 응답 헤더(CSP 포함), 옛 주소 redirect
```

빌드가 `public/` 아래에 만드는 것(`data/`, `feed.xml`, `en/feed.xml`, `tags/`, `en/tags/`, `sitemap.xml`, `static/images` 연결)은 git에 넣지 않는다.

### 2.2 콘텐츠 폴더

레포 밖에 있고 환경 변수 `CONTENT_DIR`이 가리킨다. `tests/fixtures/content/`가 같은 구조다.

```
<CONTENT_DIR>/
  blog/<locale>/<parent>/<category>/<file>.mdx   # 글 (FR-135)
  glossary/<letter>.jsonl                        # 용어사전. letter는 0-9, a ~ z (FR-137)
  images/...                                     # 글 이미지. /static/images/... 로 나간다 (FR-66)
  category-tree.json                             # 상위 카테고리 이름, 카테고리 순서와 표시 이름 (FR-140)
```

### 2.3 서버

```
<배포 루트>/
  repo/                 # 레포 clone. 배포 명령이 여기서 git pull 한다
  releases/<시각>/      # 배포마다 하나. 코드 사본, node_modules, .next, public
  current               # 지금 나가는 release를 가리키는 symlink
  env                   # 환경 변수 파일 (레포에 없다, 10절)
```

release는 최근 3개만 남긴다.
