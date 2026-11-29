### 4.8 주소와 검색 색인 (FR-117 ~ FR-134, FR-162 ~ FR-169, FR-172, FR-175)

| 항목 | 내용 |
| --- | --- |
| 책임 | 주소마다 무엇을 주는지 정한다: 정적 페이지, redirect, 404. 색인에 필요한 메타(canonical, hreflang, JSON-LD, Open Graph), 사이트맵, 피드, `robots.txt`, `ads.txt`, 방문 분석 beacon을 맡는다 |
| 제공 인터페이스 | SRS 6.1의 주소 전부. FR-117 ~ FR-134, FR-162 ~ FR-169, FR-172, FR-175. 사용사례: UC-2, UC-7, UC-10 |
| 의존 | 콘텐츠 파이프라인(글, 트리, 피드와 사이트맵 생성), 빌드와 edge(`/`의 edge redirect) (2026-11-30 변경. 이전 부품 이름은 "배포와 edge") |
| 구현 모듈 | `src/app/[locale]/**/page.tsx`의 `generateStaticParams`와 `generateMetadata`, `src/seo/metadata.ts`, `jsonld.ts`, `src/redirects/legacy.ts`, `src/proxy.ts`, `next.config.ts`, `scripts/generate-feeds.ts`, `generate-sitemap.ts`, `src/shell/Analytics.tsx` |

#### 4.8.1 구성

요청 하나를 처리하는 순서는 다음과 같다. 위에서 먼저 걸린 것이 답한다.

| 순서 | 누가 | 무엇을 | 응답 |
| --- | --- | --- | --- |
| 1 | Cloudflare edge | `http://` 요청 | HTTPS로 301 (NFR-8) |
| 2 | Cloudflare edge | `/` | 언어에 맞춰 307 (FR-129, FR-172) |
| 3 | Cloudflare edge | cache에 있는 주소 | cache된 응답 |
| 4 | Next.js `redirects()` | 옛 주소 규칙에 걸리는 주소 | 308 한 번 (FR-130, FR-131, FR-165) |
| 5 | `proxy.ts` | `/` (edge 규칙이 없는 환경) | 307 |
| 6 | `proxy.ts` | 언어 접두사가 없거나 끝 슬래시가 없는 주소. 파일 확장자가 있는 주소와 `/_next/`는 건드리지 않는다 | 둘을 한 번에 고친 주소로 308 (FR-164) |
| 7 | Next.js `public/` | 파일이 있는 주소 (`/feed.xml`, `/data/...`, `/static/...`, `/sitemap.xml`, `/robots.txt`, `/ads.txt`) | 파일 |
| 8 | Next.js | 빌드 때 만든 페이지 | 200 |
| 9 | Next.js `[locale]/[...rest]` | `/<locale>/` 아래 그 밖 | 404, 셸 안 오류 대화상자 (FR-114) |
| 10 | Next.js `global-not-found` | 어느 layout에도 안 맞는 주소 | 404, 셸 없는 오류 대화상자 |

`next.config.ts`의 주소 관련 설정은 세 개다.

```ts
const config: NextConfig = {
  trailingSlash: true,              // 주소는 전부 / 로 끝난다 (DR-3)
  skipTrailingSlashRedirect: true,  // 끝 슬래시 redirect를 proxy.ts가 맡아 한 번에 끝낸다 (3.1)
  redirects: async () => legacyRedirects(),
  headers: async () => responseHeaders(),   // 9절
};
```

모든 `[locale]`, `[parent]`, `[category]`, `[slug]`, `[lang]` 페이지는 `generateStaticParams`로 빌드 때 전부 만들고 `dynamicParams = false`다. 빌드 때 없던 주소는 서버가 그리지 않고 404를 준다. 요청을 받아 그리는 페이지가 없으므로 서버 응답에 `Set-Cookie`가 붙을 일이 없다 (NFR-13). (2026-11-30 추가) 예외는 `/<locale>/` 아래 404다. `[...rest]`와 `not-found.tsx`가 셸 layout과 함께 요청 때 그려지고, 셸 데이터는 build 산출물에서 읽는다 (4.1.6, 4.2.1). 이 응답에도 `Set-Cookie`가 없다(빌드 테스트).

#### 4.8.2 정적 페이지 (FR-117 ~ FR-120)

- 경로: 홈, 상위 카테고리, 카테고리, 글, client 창 주소.
- 입력: 콘텐츠 파이프라인의 글과 트리.
- 처리: `generateStaticParams`가 낸 값마다 HTML과 RSC payload를 빌드 때 만든다. 글과 폴더 route는 직접 진입용 페이지와 가로챈 route 두 벌이 만들어진다 (3.1. 카테고리 route는 2026-11-29 추가 check로 확인했다. 상위 카테고리 route는 같은 방식이라 따로 확인하지 않았다).
- 응답: 200. `Cache-Control: s-maxage=31536000`.
- 오류: 없는 주소는 404.

#### 4.8.3 메타 (FR-121, FR-122, FR-133, FR-134, FR-167, FR-168)

- 경로: 모든 페이지의 `generateMetadata`.
- 입력: 페이지 종류, 글 정보.
- 처리: `src/seo/metadata.ts`의 `pageMetadata(kind, data)` 하나가 만든다.

| 메타 | 값 | 대상 | FR |
| --- | --- | --- | --- |
| `<title>`, description | 글은 제목과 `summary`, 그 밖은 화면 이름과 사이트 설명 | 전부 | FR-133 |
| canonical | 자기 주소(절대 주소, 끝 `/`) 하나 | 전부 | FR-121 |
| hreflang `ko`, `en`, `x-default`(영어 주소) | 번역 짝의 주소 | 홈, 상위 카테고리, 카테고리, `hasTranslation`인 글 | FR-122 |
| Open Graph `og:title`, `og:description`, `og:url`, `og:image` | 이미지는 글이면 그 글의 공유 카드(4.10.8), 그 밖은 사이트 공용 그림 한 장 (2026-11-29 변경. 이전에는 전부 공용 그림이었다) | 전부 | FR-134, FR-148 |
| `twitter:card` (2026-11-29 추가) | `summary_large_image` | 글 | FR-226 |
| JSON-LD `BlogPosting` | 제목, 발행일, 수정일(`lastmod`, 없으면 `date`), 주소 | 글 | FR-167 |
| RSS autodiscovery | 현재 언어 전체 피드 | 전부 | FR-168 |
| robots `noindex` | | 검색 결과 주소와 공지사항 주소 (2026-11-29 변경. 공지사항 주소를 더했다) | DR-11 |

- 응답: `<head>`의 태그.
- 오류: 해당 없음.
- 창을 열어 주소가 바뀔 때는 문서를 다시 받지 않으므로 `<title>`은 창 관리자가 활성 창의 제목으로 `document.title`을 바꾼다. 크롤러는 주소마다 문서를 따로 받으므로 서버 HTML의 메타를 본다.

#### 4.8.4 사이트맵, robots, ads.txt, favicon (FR-123 ~ FR-125, FR-132, FR-162, FR-163, FR-169)

- 경로: `/sitemap.xml`, `/robots.txt`, `/ads.txt`, favicon 파일.
- 입력: 글, 트리.
- 처리: `scripts/generate-sitemap.ts`가 빌드 전에 `public/sitemap.xml`을 쓴다. 들어가는 주소는 두 언어의 홈, 상위 카테고리, 카테고리, 글이다. client 창 주소는 넣지 않는다 (FR-123). 글의 `lastmod`는 frontmatter `lastmod`, 없으면 `date`다 (FR-124). 홈, 상위 카테고리, 카테고리의 `lastmod`는 그 안 글의 값 중 가장 최근 것이다. 글이 0편인 카테고리는 `lastmod`를 넣지 않는다 (FR-162). 번역 짝이 있는 항목은 `xhtml:link` 세 개를 갖는다 (FR-163).
- 응답: `robots.txt`와 `ads.txt`는 레포 `public/`의 파일이다. `robots.txt`는 전체 허용과 `Sitemap:` 줄이다 (FR-125). `ads.txt`는 옛 블로그의 파일을 그대로 옮긴다 (FR-132). favicon은 로고 그림에서 투명 배경으로 뽑아 `public/`에 둔다 (FR-169).
- 오류: 해당 없음.

#### 4.8.5 RSS 피드 (FR-126 ~ FR-128, FR-166)

- 경로: `/feed.xml`, `/en/feed.xml`, `/tags/<tag>/feed.xml`, `/en/tags/<tag>/feed.xml`.
- 입력: 발행 글 중 `aiGenerated`가 아닌 것 (FR-128, DR-6), frontmatter `tags` (DR-4).
- 처리: `scripts/generate-feeds.ts`가 빌드 전에 `public/` 아래에 쓴다. tag의 slug 규칙은 옛 블로그와 같다(`github-slugger`). 그 언어의 발행 글에 한 번이라도 나온 tag는 AI 글만 가진 tag여도 피드 파일을 만든다. 그 피드는 `<item>`이 0개인 channel이다 (FR-166).
- 응답: RSS 2.0. 항목은 제목, 링크, `guid`(글 주소), 요약, 발행일, tag다. `lastBuildDate`는 빌드 시각이 아니라 피드 안 가장 최근 글의 날짜다.
- 오류: 해당 없음.

#### 4.8.6 옛 주소 redirect (FR-130, FR-131, FR-164, FR-165)

SRS가 SDD에 넘긴 결정이다.

- 경로: 옛 블로그 `data/redirects.js`의 규칙이 받던 주소, 언어 접두사 없는 주소, 쪽 번호 주소, `/<locale>/projects/`.
- 입력: pathname.
- 처리:
  - 옛 블로그의 규칙 표(옮긴 카테고리, 옮긴 글, 이름 바꾼 글, 갈아 끼운 글, tag 화면)를 `src/redirects/legacy.ts`로 옮긴다. 형식은 옛 것과 같은 `{ source, destination, permanent: true }`이고 `next.config.ts`의 `redirects()`가 쓴다. 3.1에서 이 형식이 끝 슬래시 유무와 상관없이 308 한 번에 끝나는 것을 확인했다.
  - 옮기면서 바꾸는 것은 네 가지다. 옛 규칙 중 쪽 번호 주소(`.../page/<n>/`)로 보내던 20개의 목적지를 쪽 번호를 뗀 주소로 바꾼다. 쪽 번호 주소 세 형식을 쪽 번호를 뗀 주소로 보내는 규칙을 언어 접두사가 있는 형식과 없는 형식으로 하나씩, 여섯 개 더한다 (FR-165). `/<locale>/projects/`를 `https://archive.kibotos.dev/<locale>/projects/`로 보내는 규칙을 더한다 (FR-131). 옛 규칙 중 두 번 redirect되던 하나(`/blog/unity-err`, 목적지가 합친 글 규칙의 source였다)의 목적지를 마지막 주소로 바꾼다. 그래서 `legacyRedirects()`는 183개다. (2026-11-30 변경. 이전에는 세 가지였고 쪽 번호 규칙은 세 형식만 적었다. 접두사 없는 쪽 번호 주소가 `proxy.ts`를 거쳐 두 번 redirect되지 않게 하려고 더했고, `unity-err`는 표본 대조 테스트가 찾았다. Claude 결정, 개발자 위임)
  - 규칙 표에 없는 주소 중 언어 접두사가 없는 것은 `proxy.ts`가 `/kr`을 붙인다 (FR-164).
- 응답: 308 한 번, 그다음 200.
- 오류: 어느 규칙에도 안 걸리고 페이지도 없으면 404.
- 한 번에 끝나는지는 테스트 두 개가 지킨다. 단위 테스트는 모든 규칙의 목적지가 다른 규칙의 source에 걸리지 않고 끝 슬래시로 끝나는지 본다. 종단 테스트는 규칙마다 표본 주소 하나씩을 넣은 주소 표를 돌려 308 한 번 뒤 200인지 본다 (NFR-21).

#### 4.8.7 `/`의 언어 redirect (FR-129, FR-172)

- 경로: `/`.
- 입력: `Accept-Language` 헤더.
- 처리: 규칙이 두 곳에 있다. `src/proxy.ts`는 `preferredLocale`(5.3.3)을 쓴다. 헤더를 `,`로 나눈 언어 중 `ko`이거나 `ko-`로 시작하고 `q=0`이 아닌 것이 하나라도 있으면 `/kr/`, 없거나 헤더가 없으면 `/en/`이다. Cloudflare edge의 Single Redirect 규칙(배포와 edge 부품)은 헤더 값에 `ko`가 들어 있는지만 본다(`contains "ko"`). edge 규칙이 더 느슨하다. 다른 언어 코드에 `ko`가 들어 있는 경우가 드물어 차이를 감수한다 (3.2). `ko;q=0`(한국어 거부)은 `proxy.ts`는 영어로, edge 규칙은 한국어로 본다. (2026-11-30 변경. 이전에는 `proxy.ts`가 규칙을 따로 갖고 `ko;q=0`을 둘 다 한국어로 본다고 적었다. 규칙을 `preferredLocale` 하나로 합쳤다) (Claude 결정, 블로그 Lead 지시) 서버가 켜져 있으면 edge 규칙이 먼저 답하므로 실제 방문자에게는 edge 규칙이 쓰인다. (2026-11-29 변경. 이전에는 두 곳이 같은 규칙이라고 적었다)
- 응답: 307 한 번. 응답이 방문자마다 달라서 cache하지 않는다(`Cache-Control: no-store`).
- 오류: 해당 없음.

#### 4.8.8 방문 분석 (FR-175, NFR-30)

- 경로: 모든 화면.
- 입력: 환경 변수 `NEXT_PUBLIC_CF_BEACON_TOKEN`.
- 처리: `Analytics` 컴포넌트가 Cloudflare Web Analytics의 beacon script(`https://static.cloudflareinsights.com/beacon.min.js`)를 `defer`로 넣는다. beacon은 문서를 열 때 한 건을 보내고, `history.pushState`를 감지해 창을 열어 주소가 바뀔 때도 한 건을 보낸다. Next.js의 화면 전환과 창 관리자의 `pushState`가 둘 다 여기에 걸린다. 주소의 주인 창을 닫을 때 쓰는 `replaceState`는 세지 않는다.
- 응답: `cloudflareinsights.com`으로 가는 보고 요청. 쿠키와 localStorage를 쓰지 않는다 (NFR-30).
- 오류: token이 없으면(로컬, CI) script를 넣지 않는다. 테스트는 가짜 token을 주고 요청을 가로채 건수를 센다.
- Cloudflare 대시보드의 자동 주입은 끈다. 켜 두면 같은 조회가 두 번 세어진다.

#### 4.8.9 시퀀스

옛 주소로 들어오기 (UC-2의 갈래).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant E as Cloudflare edge
  participant N as Next.js
  V->>E: GET /blog/old-post
  E->>N: cache 없음, 전달
  N-->>E: 308 Location: /kr/blog/dev/git/new-post/
  E-->>V: 308
  V->>E: GET /kr/blog/dev/git/new-post/
  E-->>V: 200 HTML (cache 또는 서버)
```
