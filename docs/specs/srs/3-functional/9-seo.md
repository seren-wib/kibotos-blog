### 3.9 주소와 검색 색인 (1차)

| ID | 요구사항 | 검증 |
| --- | --- | --- |
| FR-117 | 글은 `/<locale>/blog/<parent>/<category>/<slug>/`에서 200으로 열린다. | fixture 글 주소가 전부 200이다. |
| FR-118 | 상위 카테고리는 `/<locale>/blog/<parent>/`, 카테고리는 `/<locale>/blog/<parent>/<category>/`에서 200으로 열린다. | 두 주소가 200이고 그 폴더 창이 보인다. |
| FR-119 | 글 주소의 서버 HTML은 JavaScript 실행 없이 제목과 본문 전체를 담는다. | `curl`로 받은 HTML에 본문 마지막 문단의 글자가 있다. |
| FR-120 | 상위 카테고리와 카테고리 주소의 서버 HTML은 그 안 글의 제목과 링크를 담는다. | `curl`로 받은 HTML에 그 카테고리 글 링크가 전부 있다. |
| FR-121 | 색인 대상 화면은 자기 주소를 가리키는 canonical 하나를 갖는다. | `<link rel="canonical">`이 하나이고 값이 자기 주소다. |
| FR-122 | 번역 짝이 있는 화면은 `ko`, `en`, `x-default`(영어 주소) hreflang을 갖는다. | 글 HTML의 alternate 링크 세 개가 기대 주소와 같다. |
| FR-123 | `/sitemap.xml`은 색인 대상 화면 전부를 담고, 색인 대상이 아닌 창의 주소는 담지 않는다. | 사이트맵 URL 집합이 fixture에서 계산한 집합과 같다. |
| FR-124 | 사이트맵에서 글의 `lastmod`는 글의 `lastmod`(없으면 `date`)이고, 홈과 카테고리의 `lastmod`는 그 안에서 가장 최근 글의 값이다. | 콘텐츠를 안 바꾸고 다시 빌드해도 사이트맵이 바이트 단위로 같다. |
| FR-125 | `/robots.txt`는 전체 허용과 사이트맵 주소를 담는다. | 응답에 `Sitemap:` 줄이 있다. |
| FR-126 | 전체 RSS 피드는 `/feed.xml`(KR)과 `/en/feed.xml`(EN)에 있다. | 두 주소가 200이고 유효한 RSS 2.0이다. |
| FR-127 | 카테고리별 RSS 피드는 `/tags/<tag>/feed.xml`(KR)과 `/en/tags/<tag>/feed.xml`(EN)에 있다. | 옛 블로그의 피드 주소 목록이 전부 200이다. |
| FR-128 | RSS 피드는 AI 글을 담지 않는다. | `aiGenerated: true` fixture 글이 어느 피드에도 없다. |
| FR-129 | `/`는 `/kr/`로 한 번에 리다이렉트된다. | `/` 응답이 308 한 번이고 다음 응답이 200이다. |
| FR-130 | 옛 블로그의 리다이렉트 규칙(옛 글 주소, 옛 카테고리 주소, 언어 접두사 없는 주소, `/tags/...` 화면)은 지금 주소로 한 번에 308 리다이렉트된다. | 옛 `data/redirects.js`에서 뽑은 주소 표의 응답이 전부 308 한 번 뒤 200이다. |
| FR-131 | `/<locale>/projects/`는 `https://archive.kibotos.dev/<locale>/projects/`로 308 리다이렉트된다. | 응답의 `Location`이 archive 주소다. |
| FR-132 | `/ads.txt`는 옛 블로그와 같은 내용을 준다. | 응답 본문이 옛 `ads.txt`와 같다. |
| FR-133 | 화면마다 `<title>`과 meta description을 갖는다. 글의 description은 `summary`다. | 글 HTML의 description이 frontmatter `summary`와 같다. |
| FR-134 | 화면은 공유용 Open Graph 메타(제목, 설명, 주소, 사이트 공용 이미지)를 갖는다. | 글 HTML에 `og:title`, `og:description`, `og:url`, `og:image`가 있다. |
