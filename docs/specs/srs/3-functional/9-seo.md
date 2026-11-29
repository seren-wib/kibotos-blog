### 3.9 주소와 검색 색인

| ID | 요구사항 | 검증 |
| --- | --- | --- |
| FR-117 | 글은 `/<locale>/blog/<parent>/<category>/<slug>/`에서 200으로 열린다. | fixture 글 주소가 전부 200이다. |
| FR-118 | 상위 카테고리는 `/<locale>/blog/<parent>/`, 카테고리는 `/<locale>/blog/<parent>/<category>/`에서 200으로 열린다. 카테고리 트리에 적힌 카테고리는 글이 0편이어도 200이다. | 두 주소가 200이고 그 폴더 창이 보인다. 글 0편 카테고리 fixture의 주소도 200이고 빈 폴더 창이 보인다. |
| FR-119 | 글 주소의 서버 HTML은 JavaScript 실행 없이 제목과 본문 전체를 담는다. | `curl`로 받은 HTML에 본문 마지막 문단의 글자가 있다. |
| FR-120 | 상위 카테고리와 카테고리 주소의 서버 HTML은 그 안 글의 제목과 링크를 담는다. | `curl`로 받은 HTML에 그 카테고리 글 링크가 전부 있다. |
| FR-121 | 색인 대상 화면은 자기 주소를 가리키는 canonical 하나를 갖는다. | `<link rel="canonical">`이 하나이고 값이 자기 주소다. |
| FR-122 | 번역 짝이 있는 화면은 `ko`, `en`, `x-default`(영어 주소) hreflang을 갖는다. | 글 HTML의 alternate 링크 세 개가 기대 주소와 같다. |
| FR-123 | `/sitemap.xml`은 색인 대상 화면 전부를 담고, 색인 대상이 아닌 창의 주소는 담지 않는다. | 사이트맵 URL 집합이 fixture에서 계산한 집합과 같다. |
| FR-124 | 사이트맵에서 글의 `lastmod`는 글 frontmatter의 `lastmod`이고, 없으면 `date`다. | fixture 글의 사이트맵 `lastmod`가 frontmatter 값과 같다. |
| FR-125 | `/robots.txt`는 전체 허용과 사이트맵 주소를 담는다. | 응답에 `Sitemap:` 줄이 있다. |
| FR-126 | 전체 RSS 피드는 `/feed.xml`(KR)과 `/en/feed.xml`(EN)에 있다. | 두 주소가 200이고 유효한 RSS 2.0이다. |
| FR-127 | 카테고리별 RSS 피드는 `/tags/<tag>/feed.xml`(KR)과 `/en/tags/<tag>/feed.xml`(EN)에 있다. | 옛 블로그의 피드 주소 목록이 전부 200이다. |
| FR-128 | RSS 피드는 AI 글을 담지 않는다. | `aiGenerated: true` fixture 글이 어느 피드에도 없다. |
| FR-129 | `/`는 브라우저 언어에 한국어가 있으면 `/kr/`로, 없으면 `/en/`으로 한 번에 리다이렉트된다. (2026-11-29 변경. 이전에는 언제나 `/kr/`로 보낸다고 적었다) | `Accept-Language: ko-KR`이면 `Location`이 `/kr/`, `en-US`이거나 헤더가 없으면 `/en/`이고, 응답은 307 한 번이며 다음 응답이 200이다. |
| FR-130 | 옛 블로그 `data/redirects.js`의 규칙 176개(옛 글 주소, 옛 카테고리 주소, `/tags/...` 화면)가 받던 주소는 지금 주소로 한 번에 308 리다이렉트된다. | 규칙마다 표본 주소 하나씩을 넣은 주소 표의 응답이 전부 308 한 번 뒤 200이다. |
| FR-131 | `/<locale>/projects/`는 `https://archive.kibotos.dev/<locale>/projects/`로 308 리다이렉트된다. | 응답의 `Location`이 archive 주소다. |
| FR-132 | `/ads.txt`는 옛 블로그와 같은 내용을 준다. | 응답 본문이 옛 `ads.txt`와 같다. |
| FR-133 | 화면마다 `<title>`과 meta description을 갖는다. 글의 description은 `summary`다. | 글 HTML의 description이 frontmatter `summary`와 같다. |
| FR-134 | 화면은 공유용 Open Graph 메타(제목, 설명, 주소, 이미지)를 갖는다. 이미지는 글이면 그 글의 공유 카드(FR-148)이고 그 밖의 화면은 사이트 공용 이미지다. (2026-11-29 변경. 이전에는 모든 화면이 사이트 공용 이미지였다) | 글 HTML에 `og:title`, `og:description`, `og:url`, `og:image`가 있다. |
| FR-162 | 사이트맵에서 홈, 상위 카테고리, 카테고리의 `lastmod`는 그 안에서 가장 최근 글의 값이다. (2026-11-29 추가. FR-124에서 나눔) | 카테고리의 값이 그 안 최신 글의 값과 같고, 콘텐츠를 안 바꾸고 다시 빌드해도 사이트맵이 바이트 단위로 같다. |
| FR-163 | 사이트맵의 번역 짝이 있는 항목은 `ko`, `en`, `x-default` alternate 링크를 갖는다. (2026-11-29 추가) | 사이트맵 XML의 글 항목에 `xhtml:link` 세 개가 있다. |
| FR-164 | 언어 접두사가 없는 그 밖의 옛 주소는 `/kr`를 붙인 주소로 한 번에 308 리다이렉트된다. (2026-11-29 추가. FR-130에서 나눔) | `/about`, `/glossary`, `/blog/dev/git/` 응답이 308 한 번이고 `Location`이 `/kr/...`이다. |
| FR-165 | 옛 블로그의 쪽 번호 주소(`/<locale>/page/<n>/`, `/<locale>/blog/<parent>/page/<n>/`, `/<locale>/blog/<parent>/<category>/page/<n>/`)는 쪽 번호를 뗀 주소로 한 번에 308 리다이렉트된다. (2026-11-29 추가) | `/kr/page/2/`는 `/kr/`로, `/kr/blog/dev/git/page/2/`는 `/kr/blog/dev/git/`로 308 한 번이다. 옛 규칙이 쪽 번호 주소로 보내던 20개도 한 번에 끝난다. |
| FR-166 | 글이 0편인 RSS 피드도 항목 없는 channel로 200을 준다. (2026-11-29 추가) | 글이 전부 AI 글인 tag fixture의 피드가 200이고 `<item>`이 0개다. |
| FR-167 | 글 HTML은 글 정보를 담은 JSON-LD(`BlogPosting`)를 갖는다. (2026-11-29 추가) | 글 HTML의 `application/ld+json`에 제목, 발행일, 수정일, 주소가 있다. |
| FR-168 | 화면 HTML은 현재 언어 전체 피드를 가리키는 RSS autodiscovery 링크를 갖는다. (2026-11-29 추가) | `<link rel="alternate" type="application/rss+xml">`의 주소가 현재 언어 피드다. |
| FR-169 | favicon은 로고 그림에서 뽑은 투명 배경 그림이다. (2026-11-29 추가) | favicon 요청이 200이고 그림 모서리 픽셀의 alpha가 0이다. |
| FR-172 | `/`의 리다이렉트는 블로그 Pod가 하나도 응답하지 않아도 동작한다. (2026-11-29 추가. 2026-11-30 변경. 이전에는 "서버가 꺼져 있어도"였다) | 블로그 Deployment의 replica를 0으로 둔 상태에서 `/` 응답이 307이고 `Location`이 언어에 맞다. (2026-11-30 변경. 이전에는 "서버 프로세스를 내린 상태에서"였다) |
| FR-175 | 화면을 열 때마다 방문 분석 도구에 조회 한 건(주소, 유입 경로)을 보낸다. 창을 열어 주소가 바뀔 때도 한 건으로 센다. 도구는 Cloudflare Web Analytics다 (SDD 12.1). (2026-11-29 추가) | 글 주소를 열면 분석 요청이 1건 나가고, 홈에서 글 창을 열면 1건이 더 나간다. |
