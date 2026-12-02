## 2. 단위 테스트

Vitest의 Node 환경에서 돈다. 대상은 SDD 5절의 공개 함수다. 브라우저, 빌드, 네트워크가 없다. 시각이 필요한 함수는 시각을 인자로 받거나 가짜 타이머를 쓴다. 기대 열은 SRS 검증을 줄여 옮긴 것이다. 화면에서 보이는지는 4절이, 빌드 결과물에 들어갔는지는 3절이 따로 본다.

### 2.1 콘텐츠 (`src/content/`, `scripts/`)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-135 getPosts derives parent, category, slug and locale from the file path` | FR-135 | fixture 폴더의 글이 경로대로 분류된다 |
| `DR-5 getPosts leaves out draft posts` | DR-5 | `draft: true` fixture 글이 결과에 없다 |
| `FR-136 parseFrontmatter reads the eight frontmatter values` | FR-136 | fixture 글의 여덟 값이 읽은 결과와 같다 |
| `FR-170 parseFrontmatter fails with the file name when title is missing` | FR-170 | `title` 없는 입력에서 파일 이름이 든 오류가 난다 |
| `FR-171 collectErrors reports both file paths for a duplicate slug` | FR-171 | 같은 파일 이름을 두 카테고리에 둔 입력에서 두 경로가 든 오류가 나온다 |
| `FR-139 collectErrors reports the file and slug of an unknown glossary link` | FR-139 | 없는 slug 입력에서 파일 이름과 slug가 든 오류가 나온다 |
| `FR-46, FR-50 toMeta orders a category by natural sort of file names` | FR-46, FR-50 | `ch2`의 `order`가 `ch10`보다 작다 |
| `FR-71 getNeighbors returns previous and next in chapter order` | FR-71 | 카테고리 첫 글에는 이전이 없고, 가운데 글의 이전·다음이 장 순서와 같다 |
| `FR-59 compilePost returns headings in document order` | FR-59 | 목차 항목이 본문 헤딩과 같은 순서다 |
| `FR-62 compilePost highlights code blocks` | FR-62 | 코드 블록에 강조 토큰이 있다 |
| `FR-157 compilePost puts the file name above a titled code block` | FR-157 | 파일 이름이 있는 코드 블록 위에 그 이름 요소가 있다 |
| `FR-64 compilePost renders inline and block math as KaTeX` | FR-64 | `$...$`와 `$$...$$`가 KaTeX 마크업으로 나온다 |
| `FR-138, FR-68 remarkGlossaryLinks turns glossary links into marked term links` | FR-138, FR-68 | 용어 링크가 `/<locale>/glossary/#<slug>`를 가리키고 전용 class가 있다 |
| `FR-137 getGlossary reads one term per jsonl line` | FR-137 | fixture jsonl의 용어가 `term`, `categories`, `ko`, `en`으로 읽힌다 |
| `FR-81, DR-8 getGlossary merges terms that differ only in case` | FR-81 | `API`와 `api` 두 줄이 항목 하나로 나온다 |
| `FR-140 getTree keeps the tree order and falls back to folder names` | FR-140 | 순서가 트리 파일과 같고, 트리에 없는 폴더가 폴더 이름으로 나온다 |
| `FR-3 getTree counts published posts per parent category` | FR-3 | 상위 카테고리의 수가 fixture에서 센 발행 글 수와 같다 |
| `FR-126 buildFeed returns an RSS 2.0 channel` | FR-126 | XML로 읽히고 `rss version="2.0"`과 channel의 제목, 링크, 설명이 있다 |
| `FR-128, DR-6 buildFeed leaves out AI posts` | FR-128 | `aiGenerated: true` 글이 항목에 없다 |
| `FR-166 buildFeed returns a channel with no items for an AI-only tag` | FR-166 | `<item>`이 0개인 channel이다 |
| `FR-123 buildSitemap lists every indexable address and no client window address` | FR-123 | URL 집합이 fixture에서 계산한 집합과 같다 |
| `FR-124 buildSitemap uses lastmod, then date, for a post` | FR-124 | 글의 `lastmod`가 frontmatter `lastmod`이고 없으면 `date`다 |
| `FR-162 buildSitemap gives a category the lastmod of its newest post` | FR-162 | 카테고리의 값이 그 안 최신 글의 값과 같다 |
| `FR-163 buildSitemap adds ko, en and x-default links to translated entries` | FR-163 | 글 항목에 `xhtml:link` 세 개가 있다 |
| `FR-83 buildSearchIndex includes body text per locale` | FR-83 | 본문에만 있는 낱말이 그 언어 색인에 있고 다른 언어 색인에는 없다 |
| `FR-204 parseNoticeFrontmatter reads title, date, type, start and end` | FR-204 | fixture 공지의 다섯 값이 읽은 결과와 같다 |
| `FR-205 parseNoticeFrontmatter fails with the file name for an unknown type` | FR-205 | `type: notice` 입력에서 파일 이름이 든 오류가 난다 |
| `FR-206, DR-15 notices never enter posts, search index, feed or sitemap` | FR-206 | 공지 제목이 네 생성 함수의 결과 어디에도 없다 |

### 2.2 창 관리자 (`src/windows/`)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-29 initialState opens latest, glossary and categories on the home address` | FR-29 | 창이 3개이고 이름이 목록과 같다 |
| `FR-30 initialState opens no window on the home address at phone width` | FR-30 | 보이는 창이 0개다 |
| `FR-35 initialState opens the route window maximized on direct entry` | FR-35 | 글 주소의 첫 상태에 글 창 하나가 최대화다 |
| `FR-10 windowsReducer taskbarClick opens a closed or minimized window in front` | FR-10 | 창이 보이고 맨 앞이다 |
| `FR-11 windowsReducer taskbarClick minimizes the front window` | FR-11 | 창이 보이지 않고 상태에 남는다 |
| `FR-12 windowsReducer taskbarClick brings a covered window to the front` | FR-12 | 그 창이 맨 앞이다 |
| `FR-13 windowsReducer minimizeAll hides every window and keeps them` | FR-13 | 보이는 창이 0개이고 창은 남는다 |
| `FR-22 windowsReducer move shifts the window by the drag distance` | FR-22 | (100, 50)을 주면 위치가 같은 만큼 바뀐다 |
| `FR-23 windowsReducer minimize hides the window` | FR-23 | 창이 보이지 않고 상태에 남는다 |
| `FR-24, FR-25 windowsReducer toggleMaximize fills the desktop and restores` | FR-24, FR-25 | 최대화 상태가 되고, 다시 부르면 이전 위치·크기와 같다 |
| `FR-27 windowsReducer close removes a non-menu window` | FR-27 | 글 창이 상태에서 사라진다 |
| `FR-28 windowsReducer focus makes only that window active` | FR-28 | 그 창만 활성이다 |
| `FR-31 windowsReducer opens every window maximized at phone width` | FR-31 | `phone`이 참이면 연 창이 최대화다 |
| `FR-34 windowsReducer popstate closes the window that owned the address` | FR-34 | 직전에 주소를 바꾸며 연 창이 없다 |
| `FR-33 pathOfWindow returns the route address of post and folder windows` | FR-33 | 글 창의 주소가 글 주소다 |
| `FR-151, FR-203 pathOfWindow returns the client window addresses` | FR-151, FR-203 | 글 목록, 용어사전, 프로필, 플레이그라운드, RSS 구독, 검색 결과, 공지사항, 개인정보처리방침 창의 주소가 SDD 4.1.1 표와 같다 |
| `FR-152 windowFromPath maps a client window address back to its window` | FR-152 | 용어사전 주소가 용어사전 창으로 풀린다 |

### 2.3 셸, 언어, 바탕 장면 (`src/shell/`, `src/i18n/`, `src/scene/`)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-110 resolveTheme follows the device scheme in system mode` | FR-110 | `system`에 기기 설정 dark를 주면 다크다 |
| `FR-109 themeInitScript applies the stored mode before first paint` | FR-109 | script 문자열을 가짜 `document`와 `localStorage`를 넣은 `node:vm` context에서 돌리면, 저장된 `theme` 값대로 문서에 표시가 붙는다. Node 환경에는 둘이 없어서 가짜를 넣는다 |
| `FR-289, FR-290 the settings list five fonts and four sizes with Noto Sans KR and 16 first as defaults` | FR-289, FR-290 | `READING_FONTS`가 다섯 개, `READING_SIZES`가 `14`, `16`, `18`, `20`이고 기본값이 `noto-sans-kr`, `16`이다 (2026-12-02 추가) |
| `FR-291 readingInitScript applies the stored font and size before first paint` | FR-291 | script 문자열을 가짜 `document`와 `localStorage`로 돌리면 저장된 두 값이 `data-reading-font`, `data-reading-size`로 붙는다 (2026-12-02 추가) |
| `FR-291 readingInitScript sets nothing for unknown values or blocked storage` | FR-291 | 목록 밖 값이나 던지는 저장소에서는 속성이 붙지 않는다 (2026-12-02 추가) |
| `FR-103 otherLocalePath returns the same screen in the other locale` | FR-103 | KR 글 주소가 같은 slug의 EN 글 주소로 바뀐다 |
| `FR-104 otherLocalePath returns the other home when there is no translation` | FR-104 | 번역본 없는 글에서 `/en/`이 나온다 |
| `FR-129 preferredLocale picks kr only when Korean is accepted` | FR-129 | `ko-KR`이면 `kr`, `en-US`이거나 헤더가 없으면 `en`이다 |
| `FR-105, DR-9 the English dictionary has no Hangul and no dictionary says 노트북` | FR-105 | 영어 사전 값에 한글이 없고, 두 사전에 '노트북'이 없다 |
| `FR-188 count uses English singular and plural units` | FR-188 | 1은 `1 post`, 11은 `11 posts`, 용어 1은 `1 term`이다 |
| `FR-14 formatDate prints the device date as YYYY-MM-DD` | FR-14 | 2026-12-31에 `2026-12-31`이 나온다 |
| `FR-15 formatTime prints the device time as HH:MM` | FR-15 | 09:05에 `09:05`가 나온다 |
| `FR-179 celestialPosition stays in the top-right quarter of the visible area` | FR-179 | 1920×1080과 390×844에서 원판이 보이는 바탕 영역 오른쪽 위 4분의 1 안에 있다 |
| `FR-180 sceneAt changes the glow radius and keeps the disc` | FR-180 | 두 시점의 빛 번짐 반지름이 다르고 원판 값은 같다 |
| `FR-181 sceneAt twinkles stars with different periods` | FR-181 | 두 시점에 밝기가 바뀐 별이 있고, 별 두 개의 주기가 다르다 |
| `FR-182 sceneAt shows a shooting star every 4 to 10 seconds` | FR-182 | 60초를 0.1초 간격으로 훑으면 별똥별이 6~15번이고 간격이 전부 4~10초다 |
| `FR-183 sceneAt flickers the barn light at night only` | FR-183 | 밤 장면 두 시점의 불빛 밝기가 다르고 낮 장면에는 불빛이 없다 |
| `FR-222 moonHit rejects points outside the moon` | FR-222 | 달 바깥 좌표에 거짓, 달 안 좌표에 참이다 |
| `FR-223 sceneAt moves the rabbit between two instants` | FR-223 | `rabbit`이 참일 때 두 시점의 토끼 값이 다르다 |

### 2.4 창 기능 (`src/features/`)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-44 filterPosts keeps only the chosen category` | FR-44 | `dev/git`을 주면 결과가 전부 `dev/git`이다 |
| `FR-45 filterPosts filters by level and by study posts` | FR-45 | Lv2를 주면 결과가 전부 `level: 2`다 |
| `FR-46 filterPosts sorts by newest, oldest and chapter order` | FR-46 | 순서가 기준과 같고 장 순서에서 `ch2`가 `ch10`보다 앞이다 |
| `FR-83 searchPosts matches title, summary and body without case` | FR-83 | 본문에만 있는 낱말로 그 글이 나온다 |
| `FR-85 searchPosts returns the match count and an excerpt around the match` | FR-85 | 일치 횟수와 `before`, `match`, `after`로 나뉜 발췌가 나온다 |
| `FR-91 suggest proposes the closest known word` | FR-91 | `kubernetse`에 `kubernetes`가 나온다 |
| `FR-79, FR-86 findTerms matches term names without case` | FR-79, FR-86 | `tailscale`과 `tail`로 `Tailscale`이 나온다 |
| `FR-74 letterOf files terms under 0-9 and A to Z` | FR-74 | 숫자로 시작하는 용어는 `0-9`, 그 밖은 첫 글자의 대문자다 |
| `FR-94 parseFeed returns the recent items of a feed` | FR-94 | 피드 XML의 최근 항목이 순서대로 나온다 |
| `FR-72 giscusTerm strips the leading slash from the post address` | FR-72 | 글 주소에서 맨 앞 `/`를 뗀 pathname이다 |
| `FR-98, NFR-12 getRunner sends only C and C++ to Compiler Explorer` | FR-98, NFR-12 | 가짜 `fetch`로 C와 C++ 실행의 요청 host가 godbolt.org뿐이고, 가짜 응답의 출력이 결과로 나온다 |

### 2.5 주소와 검색 색인 (`src/seo/`, `src/redirects/`, `src/proxy.ts`, `next.config.ts`)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-121 pageMetadata sets one canonical to the page's own address` | FR-121 | canonical이 하나이고 자기 주소다 |
| `FR-122 pageMetadata sets ko, en and x-default alternates` | FR-122 | alternate 세 개가 기대 주소와 같고 `x-default`가 영어 주소다 |
| `FR-133 pageMetadata uses the post summary as the description` | FR-133 | description이 frontmatter `summary`와 같다 |
| `FR-134 pageMetadata sets Open Graph title, description, url and image` | FR-134 | 네 값이 있다 |
| `FR-168 pageMetadata links the current locale's feed` | FR-168 | RSS autodiscovery 주소가 현재 언어 피드다 |
| `FR-167 blogPostingJsonLd carries title, dates and address` | FR-167 | 제목, 발행일, 수정일, 주소가 있다 |
| `FR-130 legacyRedirects holds the 176 old rules and none chains into another` | FR-130 | 옛 규칙 176개가 다 있고, 모든 목적지가 다른 규칙의 source에 걸리지 않으며 끝 슬래시로 끝난다 |
| `FR-131 legacyRedirects sends projects to the archive host` | FR-131 | `/<locale>/projects/`의 목적지가 archive 주소다 |
| `FR-165 legacyRedirects strips page numbers in one step` | FR-165 | 쪽 번호 주소 세 형식이 쪽 번호를 뗀 주소로 가고, 옛 규칙이 쪽 번호 주소로 보내던 20개의 목적지에 쪽 번호가 없다 |
| `FR-164 normalizePath adds /kr and the trailing slash in one step` | FR-164 | `/about`, `/glossary`, `/blog/dev/git/`가 `/kr/...`로 바뀐다 |
| `FR-164 proxy answers one 308 to the fixed address and keeps the query` (2026-11-30 추가) | FR-164 | `/blog/dev/git?x=1`이 308이고 `Location`이 `/kr/blog/dev/git/?x=1`이다 |
| `FR-129 proxy sends / by Accept-Language with an uncached 307` (2026-11-30 추가) | FR-129 | 한국어가 하나라도 있으면 `/kr/`, 없거나 헤더가 없으면 `/en/`이고, 307에 `Cache-Control: no-store`다 |
| `FR-164 proxy passes built addresses through and skips files and /_next/` (2026-11-30 추가) | FR-164 | 고칠 것 없는 주소는 통과하고, matcher가 확장자 있는 주소와 `/_next/`를 받지 않는다 |
| `NFR-42 proxy drops preview and draft mode cookies before the page renders` (2026-11-30 추가) | NFR-42 | `__prerender_bypass`와 `__next_preview_data`가 페이지로 넘기는 cookie에서 빠지고 다른 cookie는 남는다 |
| `FR-121 absoluteUrl puts the site address in front of the path` (2026-11-30 추가) | FR-121 | `SITE_URL` 기본값이 붙는다 |
| `DR-11 pageMetadata sets noindex only on the search results` (2026-11-30 추가) | DR-11 | 검색 결과에만 `noindex`가 있다 |
| `NFR-4 responseHeaders caches files by the SDD 4.9.3 table` (2026-11-30 추가) | NFR-4 | `public/` 파일 경로마다 `Cache-Control`이 SDD 4.9.3 표의 값이고 페이지는 Next.js 기본값이다 |
| `NFR-20 collectErrors reports site links that are neither built nor a legacy redirect source` (2026-11-30 추가) | NFR-20 | fixture에 없는 글 주소와 없는 화면 주소 두 개만 오류로 나오고, 빌드될 주소와 옛 주소 규칙의 source는 통과한다 |
| `NFR-29 responseHeaders sets the four security headers` | NFR-29 | 네 헤더가 SDD 9.2의 값이다 |
| `NFR-10 contentSecurityPolicy allows only the listed origins` | NFR-10 | 외부 출처가 giscus, Compiler Explorer, 방문 분석 도구뿐이고, 광고 설정 값을 줄 때만 AdSense 출처가, GA4 측정 ID를 줄 때만 GA4 출처가 들어간다. 두 값을 따로 줘도 각자의 출처만 더해진다 |

### 2.6 부가 화면

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-143 unreadNotices returns notices that were never read` | FR-143 | 그 언어의 읽은 id(`notices-read:<locale>`)가 비었고 오늘 발행된 공지가 있으면 1개, 공지가 0개면 0개다 |
| `FR-201 unreadNotices ignores notices older than 30 days` | FR-201 | 가짜 시계 기준 31일 전 공지는 빠지고 30일 전 공지는 남는다 |
| `FR-200 markAllRead stores the listed ids and drops unknown ones` | FR-200 | 저장 뒤 `unreadNotices`가 0개다 |
| `FR-196 formatRange prints the maintenance window in the device time zone` | FR-196 | fixture 공지가 Asia/Seoul에서 `2026-12-01 02:00 ~ 04:00`, UTC에서 `2026-11-30 17:00 ~ 19:00`이다. 시작 `2026-12-01T23:00+09:00`, 끝 `2026-12-02T01:00+09:00`이면 Asia/Seoul에서 `2026-12-01 23:00 ~ 2026-12-02 01:00`이다 |
| `FR-147 isNew is true only on the post's date` | FR-147 | 가짜 시계가 `date`와 같은 날이면 참, 다음 날이면 거짓이다 |
| `FR-216 menuPosition keeps the menu inside the viewport` | FR-216 | 오른쪽 아래 끝 좌표를 줘도 네 변이 viewport 안이다 |
| `FR-213 sortIcons orders by name and back to the default order` | FR-213 | `name`이면 사전 순서, `default`면 FR-2의 순서다 |
| `FR-218 iconPath returns the window address, or home for the latest posts icon` | FR-218 | 용어사전은 `/<locale>/glossary/`, 최신 글은 홈 주소다 |
| `DR-17 missingCollectedTools lists CSP origins that no collected item names in its origins` | FR-251 | 어느 항목의 `origins`에도 없는 외부 출처를 주면 그 출처가 나오고, 전부 있으면 빈 배열이다 |
| `FR-266 the source calls gtag only for js, config and the post scroll event` | FR-266 | `src/`를 TypeScript AST로 읽어 `gtag` 호출을 찾으면 시작 호출(`js`), 측정 ID 설정(`config`), 글 창 스크롤 이벤트(FR-271) 셋뿐이고, 인자에 `user_id`와 사용자 속성(`user_properties`)이 없다. `dataLayer.push`를 직접 부르는 곳도 없다 |
| `FR-271 reachedDepth is true at 90 percent and for a body that does not scroll` | FR-271 | `scrollTop + clientHeight`가 `scrollHeight`의 90% 이상이면 참, 절반이면 거짓이다. `scrollHeight`가 `clientHeight` 이하인 짧은 글은 참이다 |
| `FR-261, NFR-30 removeAnalyticsCookies removes _ga cookies for the host and the registrable domain` | FR-261, NFR-30 | `_ga`, `_ga_ABC`, 다른 이름을 돌려주는 가짜 쿠키 접근자를 넣어 부르면 `_ga`와 `_ga_`로 시작하는 이름마다 `remove`가 두 번 불린다. 한 번은 `domain` 없이, 한 번은 준 `domain`으로, 둘 다 `path: '/'`다. 다른 이름에는 불리지 않는다 |
| `FR-255 readConsent returns unset for a missing, broken or unreadable value` | FR-255 | 값이 없거나 JSON이 아니거나 저장소가 던지면 `unset`이다 |
| `FR-270 readConsent expires a rejected choice after one year and never an accepted one` | FR-270 | 가짜 날짜 기준 거부가 366일 전이면 `unset`, 364일 전이면 `rejected`다. 수락은 366일 전이어도 `accepted`다 |
| `FR-257, FR-258 writeConsent stores the choice with the date and readConsent returns it` | FR-257, FR-258 | `accepted`나 `rejected`를 쓰면 `consent`에 `{ choice, date }`가 있고 읽은 값이 그 선택이다. 쓰기에 실패해도 던지지 않는다 |
| `FR-261 clearConsent removes the stored choice` | FR-261 | 지운 뒤 읽은 값이 `unset`이다. 쿠키는 건드리지 않는다. 쿠키는 다시 불러온 문서에서 `removeAnalyticsCookies`가 지운다 (SDD 4.10.12) |
| `FR-229 adConfig returns nothing without publisher and slot ids` | FR-229 | 게시자 ID나 글 끝 광고 단위 ID가 없으면 광고 자리가 없다 |
| `FR-247 wrapTitle wraps to three lines and ends with an ellipsis` | FR-247 | 80자 제목에서 줄이 3개이고 마지막 줄이 `…`로 끝난다 |
| `FR-224 generateOgImages draws each card with the category name and title of its locale` | FR-224 | fixture의 KR 글과 EN 번역본에 대해 카드 생성 함수가 받는 카테고리 이름과 제목이 각각 그 언어의 값이다 |
| `FR-225 ogFileName changes with the title and the category name` | FR-225 | 제목이나 카테고리 이름을 바꾸면 파일 이름이 바뀐다 |
| `NFR-34 generateOgImages fails when a card is larger than 300 KB` | NFR-34 | 300 KB를 넘는 카드가 나오면 오류가 난다 |

### 2.7 점검 판정 설정 (`src/maintenance/`)

(2026-11-30 변경. 이전 제목은 "점검 화면 Worker (`workers/maintenance/`)"였고, `handle(request, fetchOrigin, fallback)`에 가짜 `fetchOrigin`을 넣어 점검 응답, 언어, 헤더, 외부 파일 없음, 화면이 아닌 주소, 통과, 회복, 대비 hostname 경로를 봤다. 점검 Worker는 seren-infra 공용 Worker가 됐고 블로그는 판정에 쓰는 설정만 낸다 (SDD 4.12). 아래 표 밑에 옮기거나 지운 행을 적는다)

대상은 `rules`, `isPageRequest(rules, request)`, `scripts/build-maintenance.ts`가 쓰는 `dist/maintenance/config.json`이다. 요청은 표준 `Request`로 만든다. Worker runtime은 띄우지 않는다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-285 the maintenance config lists exactly the locale prefixes /kr/ and /en/` (2026-11-30 추가) | FR-285 | `config.json`의 locale prefix 목록이 DR-1의 언어 둘(`/kr/`, `/en/`)과 같고 빠진 것과 남는 것이 0개다. 기본 언어가 `kr`이다 |
| `FR-286 isPageRequest treats data, feeds, sitemap, _next, og, static and RSC requests as non-page` (2026-11-30 추가) | FR-286 | `/data/posts.json`, `/feed.xml`, `/en/feed.xml`, `/tags/git/feed.xml`, `/sitemap.xml`, `/_next/static/x.js`, `/og/x.png`, `/static/images/x.png`, `RSC: 1` 헤더가 붙은 글 주소가 전부 "페이지 아님"이다 |
| `FR-286 isPageRequest treats home and post addresses as pages` (2026-11-30 추가) | FR-286 | `/kr/`, `/en/`, 글 주소, `Accept: */*`만 붙은 글 주소가 "페이지"다. `Accept`를 보지 않는다 (SDD 4.12.2) |
| `FR-286 the maintenance config carries the same rules isPageRequest uses` (2026-11-30 추가) | FR-286 | `config.json`의 페이지가 아닌 경로 prefix와 헤더가 `rules`와 같다. 키 이름이 seren-infra 점검 Worker 설정 형식(SDD 4.12.1)의 키 이름과 같다 |

- (2026-11-30, seren-infra STP로 이동) `FR-232 handle returns the 503 maintenance page when the origin is down`, `FR-233 maintenanceLocale follows the address`, `FR-234 maintenanceResponse sets Retry-After and no-store`, `FR-235 renderMaintenancePage references no other file`, `FR-236 maintenanceResponse returns a bare 503 for non-page requests`. 요구사항과 Worker 코드가 seren-infra로 갔다.
- (2026-11-30, seren-infra STP로 이동) `FR-237 handle passes 200, 3xx, 404 and 500 from the blog process through`, `FR-248 handle returns the origin response again once the origin answers`. 이 함수는 seren-infra Worker에 있다. FR-237과 FR-248은 블로그 요구사항으로 남고, 블로그 주소에서 8절 9가 본다.
- (2026-11-30 삭제. NFR-38이 지워졌다) `NFR-38 handle fetches the fallback origin with the key when the primary is down`, `NFR-38 handle does not call the fallback while the primary answers`, `NFR-38 handle returns the maintenance page when every origin is down`, `NFR-38 restoreLocation rewrites only the fallback host`.

### 2.8 빌드 Job과 대조 script의 함수 (`deploy/`, `scripts/`)

2026-11-30 추가. 빌드 Job의 단계 중 순수한 계산(SDD 4.9.2의 2, 6단계)과, 대조 script의 비교 함수를 본다. 명령을 부르는 순서는 3.7, 실제 image는 3.9, 실제 seren-infra manifest는 3.10이 본다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-273 contentHash is the same for the same files in any order` | FR-273 | fixture 콘텐츠 폴더를 두 번 복사해 파일을 만든 순서를 바꿔도 `content-hash.mjs`의 결과가 같다 |
| `FR-273 contentHash changes when one file changes or moves` | FR-273 | 한 파일의 내용 한 글자를 바꾸면 결과가 다르다. 내용은 그대로 두고 경로만 바꿔도 다르다 |
| `FR-273 imageTag is the code sha7 and the content hash7 joined by a dash` | FR-273 | tag가 `^[0-9a-f]{7}-[0-9a-f]{7}$`에 맞고, 앞 7자가 준 커밋 sha의 앞 7자다. `latest-build`는 그 정규식에 맞지 않아 Image Updater가 그 tag를 고르지 않는다. 정규식은 블로그 쪽 확인이고, SDD 10.2의 `image.tagPattern` contract 값은 `<코드 sha7>-<콘텐츠 hash7>`이다 (2026-11-30 정정. 이전에는 정규식을 `image.tagPattern`이라고 적었다) |
| `FR-273 content-hash.mjs prints the hash and fails on a missing folder` (2026-11-30 추가) | FR-273 | 명령으로 부르면 함수와 같은 hash7 한 줄을 찍는다. 없는 폴더를 주면 0이 아닌 코드로 끝난다. 빌드 Job의 2단계가 이 명령을 부른다 (SDD 4.9.2) |
| `NFR-42 the source uses neither draft mode nor server actions` (2026-11-30 추가) | NFR-42 | `src/`의 소스에 `draftMode`와 `'use server'`가 0건이다. image layer 검사(3.9)가 Next.js의 preview·Server Actions 키 파일을 허용하는 전제다 |
| `FR-276 mergeStatic copies the files the two previous images built without overwriting` | FR-276 | 임시 폴더에 새 빌드의 `.next/static`과, 직전 image 둘의 `.next/static`·`static-own.txt`를 두고 `merge-static.mjs`를 돌리면, 두 `static-own.txt`에 적힌 파일이 전부 새 폴더에 있다. 이름이 같은 파일은 새 빌드의 내용 그대로다 |
| `FR-276 mergeStatic stops at three builds of files` | FR-276 | 직전 image의 `.next/static`에 그 image가 복사해 온 더 옛 파일(`static-own.txt`에 없는 것)이 있으면 새 폴더에 들어가지 않는다. 직전 image가 없으면(첫 빌드) 새 빌드의 파일만 있다 |
| `FR-277 purgeAndWarm purges the zone before requesting the sitemap addresses` | FR-277 | 가짜 `fetch`의 기록에서 Cloudflare API의 전체 비우기 요청이 첫째이고, 그 뒤 `WARM_ORIGIN`(없으면 `SITE_URL`)의 `sitemap.xml`에 있는 주소와 정적 데이터 파일이 한 번씩 요청된다 |
| `FR-277 purgeAndWarm exits non-zero when the purge fails and only warns when warming fails` | FR-277 | 비우기 응답이 실패면 0이 아닌 코드이고 채우기 요청을 보내지 않는다. 채우기 요청 하나가 실패하면 경고 줄을 찍고 0이다 (SDD 4.9.9) |
| `FR-281 compareContract reports missing and extra env and Secret names` | FR-281 | `tests/fixtures/contract/`의 manifest에서 env 하나를 빼면 "빠짐"에, 표에 없는 env를 하나 더하면 "남음"에 그 이름이 나오고, 둘 다 없으면 빈 결과다. Secret 이름과 key 이름도 같다 |
| `FR-287 compareEdgeRules reports rules that differ from cloudflare.yaml` | FR-287 | fixture의 Cloudflare API 응답에서 Single Redirect의 상태 코드를 307에서 302로 바꾸면 그 규칙이 다른 것으로 나오고, 응답이 목록과 같으면 빈 결과다. 다른 hostname에 걸린 규칙은 보지 않는다 |
