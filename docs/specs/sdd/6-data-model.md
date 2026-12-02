## 6. 데이터 모델

DB가 없다. 데이터는 세 곳에 있다: 글쓴이가 쓰는 콘텐츠 파일, 빌드가 만드는 정적 데이터 파일, 방문자 브라우저의 저장소. 공지(6.6)는 글과 이어지지 않아 아래 그림에 없다. "테이블" 자리에 파일 형식을 적는다.

```mermaid
erDiagram
  PARENT ||--o{ CATEGORY : "아래에 둔다"
  CATEGORY ||--o{ POST : "아래에 둔다"
  POST ||--o| POST : "번역 짝 (같은 slug, 다른 언어)"
  POST }o--o{ GLOSSARY_TERM : "용어 링크"
  POST }o--o{ TAG : "frontmatter tags"
  TAG ||--|| FEED : "카테고리별 피드"
  PARENT {
    string key "폴더 이름"
    string label_kr
    string label_en
  }
  CATEGORY {
    string key "폴더 이름"
    string label
    int order "트리 순서"
  }
  POST {
    string locale
    string slug "파일 이름"
    string title
    date date
    date lastmod
    int level
    bool draft
    bool aiGenerated
  }
  GLOSSARY_TERM {
    string slug
    string term
    string ko
    string en
  }
```

### 6.1 글 (`blog/<locale>/<parent>/<category>/<file>.mdx`)

경로가 키다. 언어, 상위 카테고리, 카테고리, slug는 frontmatter가 아니라 경로에서 온다 (FR-135).

| 열 | 타입 | 키·제약 | 요구사항 |
| --- | --- | --- | --- |
| (경로) `locale` | `kr` \| `en` | 폴더 이름 | DR-1 |
| (경로) `parent`, `category` | 문자열 | 폴더 이름. 주소 조각이 된다 | DR-3, FR-135 |
| (경로) `slug` | 문자열 | 파일 이름에서 `.mdx`를 뗀 것. 같은 언어 안에서 겹치지 않는다. 두 언어의 같은 slug가 번역 짝이다 | DR-2, FR-171 |
| `title` | 문자열 | 필수 | FR-136, FR-170 |
| `date` | 날짜 `YYYY-MM-DD` | 필수 | FR-136, FR-170 |
| `tags` | 문자열 배열 | 선택. 카테고리별 피드에만 쓴다 | DR-4, FR-127 |
| `summary` | 문자열 | 선택. meta description, 피드 요약, 검색 | FR-133 |
| `draft` | 불리언 | 선택, 기본 false. true면 어디에도 나가지 않는다 | DR-5 |
| `lastmod` | 날짜 | 선택. 수정일 표시와 사이트맵 | FR-58, FR-124 |
| `level` | 1 \| 2 \| 3 | 선택. 없으면 "—" | DR-7 |
| `aiGenerated` | 불리언 | 선택, 기본 false. true면 피드에서 빠지고 화면에 표시가 붙는다 | DR-6, FR-128, FR-173, FR-174 |
| (본문) | mdx | `[Term](glossary:<slug>)`의 slug는 용어사전에 있어야 한다 | FR-138, FR-139 |

### 6.2 용어사전 (`glossary/<letter>.jsonl`)

한 줄이 용어 하나다.

| 열 | 타입 | 키·제약 | 요구사항 |
| --- | --- | --- | --- |
| `term` | 문자열 | 필수. 영어 원어 이름. 여기서 만든 slug가 키다. slug가 같은 줄은 빌드 때 한 항목으로 합친다 | DR-8, FR-81 |
| `categories` | 문자열 배열 | 선택 | FR-78 |
| `ko` | 문자열 | 한국어 설명 | FR-78 |
| `en` | 문자열 | 영어 설명 | FR-78 |

### 6.3 카테고리 트리 (`category-tree.json`)

옛 블로그의 `data/categoryTree.js`를 JSON으로 옮긴 것이다.

```json
{
  "parents": {
    "dev": { "label": { "kr": "개발", "en": "Dev" }, "children": ["unity", "git"] }
  },
  "labels": { "git": "Git" }
}
```

| 열 | 타입 | 키·제약 | 요구사항 |
| --- | --- | --- | --- |
| `parents` | 객체 | 키가 상위 카테고리 폴더 이름. 적힌 순서가 화면 순서다 | FR-140, FR-2 |
| `parents.<key>.label` | `{ kr, en }` | 언어별 이름 | FR-140 |
| `parents.<key>.children` | 문자열 배열 | 카테고리 순서. 여기 적힌 카테고리는 글이 0편이어도 주소가 생긴다 | FR-140, FR-118 |
| `labels` | 객체 | 카테고리 표시 이름. 없으면 폴더 이름 | FR-140 |

### 6.4 정적 데이터 파일 (빌드가 만든다)

SRS 6.2가 SDD에 넘긴 결정이다. 전부 `GET`으로 받는 JSON 파일이고 `public/data/` 아래에 있다. 규칙은 8절에 있다.

| 주소 | 내용 | 받는 때 | 요구사항 |
| --- | --- | --- | --- |
| `/data/<locale>/posts.json` | `PostMeta[]`. 그 언어 발행 글 전부, 발행일 내림차순 | 최신 글 창을 50개 넘게 내릴 때, 글 목록 창을 열 때 | FR-38, FR-42 |
| `/data/<locale>/shell.json` (2026-11-30 추가) | `ShellData` (4.2.1) | 브라우저는 받지 않는다. 셸 layout이 빌드 때와 요청 때(셸 안 404) 서버에서 읽는다 | FR-3, FR-114, FR-272 |
| `/data/<locale>/search.json` | `{ posts: { path, title, summary, text }[], vocab: string[] }` | 검색을 처음 제출할 때 | FR-83, FR-91 |
| `/data/glossary/<letter>.json` | `{ slug, term, categories, ko, en }[]` | 글자 섹션을 펼칠 때, 용어 팝업을 띄울 때 | FR-76, FR-69 |
| `/data/glossary/names.json` | `[slug, term, letter][]` | 용어를 처음 찾을 때, 용어 주소로 들어왔을 때 | FR-79, FR-80, FR-86 |
| `/data/<locale>/notices.json` (2026-11-29 추가) | `Notice[]`. 그 언어 공지 전부, 발행일 내림차순. 본문은 빌드 때 그린 HTML 문자열 | 공지사항 창을 열 때 | FR-142, FR-195 |

"다음 글 50개"는 50개씩 나눈 파일이 아니라 `posts.json` 한 파일이다. 글 목록 창이 거르기와 정렬 때문에 어차피 전부 필요하고, 글 209편 기준으로 한 파일이 작다. 근거와 다시 볼 신호는 12.1에 있다.

`PostMeta`의 열은 다음과 같다.

| 열 | 타입 | 키·제약 | 요구사항 |
| --- | --- | --- | --- |
| `path` | 문자열 | 글 주소. 키 | FR-117 |
| `slug`, `parent`, `category` | 문자열 | | FR-44 |
| `title` | 문자열 | | FR-36 |
| `date`, `lastmod` | `YYYY-MM-DD`, `lastmod`는 없으면 null | | FR-36, FR-58 |
| `level` | 1 \| 2 \| 3 \| null | | DR-7, FR-45 |
| `study` | 불리언 | `parent`가 `cs-fundamentals`면 true | FR-45 |
| `aiGenerated` | 불리언 | | FR-173 |
| `hasTranslation` | 불리언 | | FR-104 |
| `order` | 정수 | 같은 카테고리 안 장 순서 | FR-46, FR-50 |

### 6.5 브라우저 저장소

cluster에는 방문자 데이터가 없다 (2026-11-30 변경. 이전에는 "서버에는"). 이 사이트가 브라우저에 두는 것은 화면 설정, 화면 상태, 동의 선택뿐이다 (DR-12. 2026-11-29 변경. 동의 선택을 더했다).

| 키 | 저장소 | 값 | 요구사항 |
| --- | --- | --- | --- |
| `theme` | localStorage | `light` \| `dark` \| `system` | FR-109 |
| `reading-font` (2026-12-02 추가) | localStorage | `noto-sans-kr` | `ibm-plex-sans-kr` | `nanum-gothic` | `nanum-myeongjo` | `galmuri11`. 없으면 `noto-sans-kr` | FR-289, FR-291 |
| `reading-size` (2026-12-02 추가) | localStorage | `14` | `16` | `18` | `20`. 없으면 `16` | FR-290, FR-291 |
| `boot-seen` | sessionStorage | `1` | FR-144, FR-208 |
| `notices-read:<locale>` | localStorage | 그 언어에서 읽은 공지 id의 JSON 배열. 지금 목록에 없는 id는 쓸 때 버린다 | FR-143, FR-200 |
| `consent` (2026-11-29 추가) | localStorage | `{ choice: 'accepted' \| 'rejected', date: 'YYYY-MM-DD' }`. 없으면 선택 전이다 | FR-257, FR-258, FR-261 |

(2026-11-29 변경. 이전에는 이 표에 차수 열이 있어 `theme`이 1차, 나머지 둘이 2차였고, 공지 key가 언어 구분 없는 `notices-read` 하나였다.)

저장하지 않는 것: 아이콘 정렬(FR-213), 달토끼(FR-189), 닫은 알림 말풍선(FR-199). 전부 메모리에만 있다. GA4가 두는 쿠키(`_ga`, `_ga_<측정 ID>`, 기본 2년)와 광고가 두는 쿠키는 이 사이트가 쓰는 키가 아니고, 동의를 수락한 브라우저에만 생긴다. 댓글에 로그인하면 giscus가 localStorage에 `giscus-session`을 둔다. 이것은 동의와 무관하다 (SRS 7.1) (4.10.12. 2026-11-29 변경. 이전에는 광고가 쓰는 쿠키는 SRS 7.2 미결이라고 적었다).

창의 위치와 열린 창은 저장하지 않는다. 매번 기본 배치로 연다 (SRS 7.2 미결).

### 6.6 공지 (`notices/<locale>/<file>.mdx`)

2026-11-29 추가. 경로가 키다. 언어는 폴더에서, id는 파일 이름에서 온다. 두 언어의 같은 파일 이름이 번역 짝이다 (DR-15).

| 열 | 타입 | 키·제약 | 요구사항 |
| --- | --- | --- | --- |
| (경로) `locale` | `kr` \| `en` | 폴더 이름 | DR-15 |
| (경로) `id` | 문자열 | 파일 이름에서 `.mdx`를 뗀 것. 같은 언어 안에서 겹치지 않는다 (같은 폴더라 파일 시스템이 보장한다) | FR-200 |
| `title` | 문자열 | 필수 | FR-204, FR-205 |
| `date` | 날짜 `YYYY-MM-DD` | 필수. 발행일 | FR-142, FR-201 |
| `type` | `maintenance` \| `update` | 필수 | FR-142, FR-205 |
| `start`, `end` | 시간대가 붙은 ISO 8601 시각 | 선택. 둘 다 있거나 둘 다 없다. `end`가 `start`보다 뒤다 | FR-196 |
| (본문) | markdown | 컴포넌트와 용어 링크를 쓰지 않는다 | FR-195 |

`Notice`(데이터 파일의 항목)는 `{ id, type, title, date, start, end, html }`이고, `NoticeRef`(셸에 실리는 항목)는 `{ id, title, date }`다.

### 6.7 공유 카드 이미지

2026-11-29 추가.

| 위치 | 내용 | 요구사항 |
| --- | --- | --- |
| `public/og/<locale>/<slug>-<hash>.png` | 1200×630 PNG. `hash`는 틀 버전, 언어, 카테고리 이름, 제목, 글꼴 파일의 hash, 그리는 패키지 둘의 버전으로 만든 8자 | FR-148, FR-225 |
| cache 폴더 (`OG_CACHE_DIR`) | 같은 이름의 파일. 블로그 namespace의 PVC `blog-og-cache`(StorageClass `local-path`)에 있어 빌드 Job이 바뀌어도 남는다. 빌드 Job만 읽고 쓰고, image에는 그중 이번 빌드가 쓴 파일만 `public/og/`로 들어간다. 지워도 다음 빌드가 다시 만든다 (2026-11-30 변경. 이전에는 "release가 바뀌어도 남는다"였고 자리는 서버 배포 루트의 `og-cache/`였다) | NFR-35, FR-283 |

### 6.8 노드 목록

(삭제, 2026-11-30, 노드 명령이 없어졌다) 이전에는 기본 노드의 `<배포 루트>/nodes` 파일(한 줄에 추가 노드의 SSH 접속 이름 하나)을 적었다 (FR-238 ~ FR-241, 삭제).
