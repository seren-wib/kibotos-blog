## 3. 통합 테스트

이 프로젝트에는 DB도, 서버가 받는 쓰기 API도 없다 (SRS 6.2). 그래서 템플릿의 "API와 DB를 같이 띄우는 통합 테스트"를 "빌드 파이프라인 테스트"로 읽는다. SDD 4절과 5절이 템플릿을 같은 방식으로 바꿔 읽었다. 여러 모듈이 이어져 만드는 결과물(콘텐츠 검사 → 생성 → `next build` → `next start`의 응답)을 본다. 빌드 Job script의 순서와 실패 처리는 가짜 명령으로, 블로그 image는 Docker로 띄워서, seren-infra에 둔 블로그 manifest는 그 레포를 checkout해서 본다. (2026-11-30 변경. 이전에는 "배포 명령의 순서와 실패 처리도 여기서 가짜 명령으로 본다"였다)

앱을 띄우는 방법은 다음과 같다.

- 빌드 한 벌: `npm run test:build`가 `CONTENT_DIR=tests/fixtures/content`, 가짜 `NEXT_PUBLIC_CF_BEACON_TOKEN`, 임시 `OG_CACHE_DIR`로 `npm run build`를 한 번 돌리고, `tests/build/`의 global setup이 `CONTENT_DIR` 없이 `next start`를 빈 포트에 띄운다. 테스트는 그 포트에 `fetch`를 `redirect: 'manual'`로 보낸다. 끝나면 프로세스를 내린다. (2026-11-30 변경. 이전에는 global setup이 빌드까지 한다고 적었다)
- 광고 빌드: `npm run test:ads`가 가짜 `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT_END`와 가짜 `NEXT_PUBLIC_GA_MEASUREMENT_ID`를 더해 한 번 더 빌드한다. GA4 테스트도 이 빌드를 쓴다 (1.2). 3.6의 "광고 빌드" 행과 4.2의 광고와 동의 행이 이 빌드에서 돈다.
- 깨진 콘텐츠: fixture 폴더를 임시 폴더로 복사하고 깨진 파일 하나를 더한 뒤, 그 폴더를 `CONTENT_DIR`로 주고 `npm run check:content`나 `npm run generate`를 자식 프로세스로 돌린다. 종료 코드와 출력을 본다.
- 빌드 Job script: 임시 폴더에 작업 폴더, fixture를 복사한 콘텐츠 폴더, 공유 카드 cache 폴더를 만들고 `PATH` 앞에 가짜 `npm`, `kubectl`, `crane`, `buildctl`을 둔다. 가짜 명령은 부른 인자를 기록하고 테스트가 정한 출력과 종료 코드를 준다. `git`은 진짜를 쓰고, 테스트가 임시 git 저장소를 만들어 커밋을 쌓는다. 실제 cluster, GHCR, BuildKit은 없다. (2026-11-30 변경. 이전에는 임시 배포 루트(`repo/`, `releases/`, `current`, `env`, `nodes`)와 가짜 `git`, `npm`, `systemctl`, `nginx`, `curl`, `ssh`, `rsync`였다)
- container image: `test:build`가 남긴 기본 빌드 결과(`.next`, 빌드가 만든 `public/` 파일)에 `npm ci --omit=dev`를 더해 `Dockerfile`로 `docker buildx build --load`를 한 번 한다. 직전 image가 없는 첫 빌드다. push하지 않는다. 테스트 파일이 그 image를 container로 띄우고 끝나면 지운다. (2026-11-30 추가)
- contract 대조: `SEREN_INFRA_DIR`가 가리키는 seren-infra checkout의 `projects/kibotos-blog/`를 읽는다. CI는 그 레포 `main`을 token 없이 checkout한다 (7.1). (2026-11-30 추가)

### 3.1 콘텐츠 검사

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `NFR-25 check:content fails when CONTENT_DIR is not set` | NFR-25 | 환경 변수 없이 돌리면 0이 아닌 코드로 끝난다. fixture로 대신 빌드되지 않는다 |
| `FR-170 check:content exits non-zero and prints the file for a post without title` | FR-170 | 0이 아닌 코드로 끝나고 파일 이름이 출력된다 |
| `FR-171 check:content prints both paths for a duplicate slug` | FR-171 | 실패하고 두 경로가 출력된다 |
| `FR-139 check:content prints the slug of an unknown glossary link` | FR-139 | 실패하고 파일 이름과 slug가 출력된다 |
| `FR-205 check:content prints the file for a notice with an unknown type` | FR-205 | `type: notice`에서 0이 아닌 코드로 끝나고 파일 이름이 출력된다 |

### 3.2 생성 단계의 결과물

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-36, DR-5 posts.json lists published posts newest first` | FR-36 | 그 언어 발행 글이 날짜 내림차순이고 draft 글이 없다 |
| `FR-137 glossary letter files hold the fixture terms` | FR-137 | fixture jsonl의 용어가 `/data/glossary/<letter>.json`에 있다 |
| `FR-142 notices.json lists the locale's notices newest first` | FR-142 | fixture 공지 3개가 발행일 내림차순이다 |
| `FR-206 notice titles appear in no posts.json, search.json, feed.xml or sitemap.xml` | FR-206 | fixture 공지의 제목이 네 파일 어디에도 없다 |
| `FR-126 feed.xml and en/feed.xml are served as RSS 2.0` | FR-126 | 두 주소가 200이고 RSS 2.0으로 읽힌다 |
| `FR-127 tag feeds exist for both locales` | FR-127 | fixture tag마다 `/tags/<tag>/feed.xml`과 `/en/tags/<tag>/feed.xml`이 200이다. 옛 블로그의 피드 주소 목록은 8절에서 실제 콘텐츠로 돈다 |
| `FR-128 no feed contains an AI post` | FR-128 | `aiGenerated: true` fixture 글이 어느 피드에도 없다 |
| `FR-166 the feed of an AI-only tag is 200 with no items` | FR-166 | 200이고 `<item>`이 0개다 |
| `FR-123 sitemap.xml equals the set computed from the fixture` | FR-123 | URL 집합이 같고 client 창 주소가 없다 |
| `FR-124 sitemap lastmod of a post equals its frontmatter` | FR-124 | fixture 글의 값이 frontmatter와 같다 |
| `FR-162 sitemap.xml is byte-identical across two builds of the same content` | FR-162 | `npm run generate`를 두 번 돌린 사이트맵이 바이트 단위로 같다 |
| `FR-163 sitemap post entries carry three xhtml:link elements` | FR-163 | 글 항목에 `xhtml:link` 세 개가 있다 |
| `FR-148 og:image of a post is an absolute address to a 1200x630 PNG` | FR-148 | 글의 `og:image`가 `https://kibotos.dev/`로 시작하는 그 글의 공유 카드 주소이고, 그 경로가 200이며 PNG 머리의 크기가 1200×630이다. 글이 아닌 화면의 `og:image`는 사이트 공용 이미지다 |
| `FR-225 changing a post title changes its og:image address` | FR-225 | 제목을 바꾼 임시 폴더로 다시 생성하면 파일 이름이 이전과 다르다 |
| `NFR-34 the largest share card is 300 KB or less` | NFR-34 | `public/og/`에서 가장 큰 파일이 300 KB 이하다. 넘으면 생성 단계가 빌드를 실패시킨다 (2절) |
| `NFR-35 a second generate run creates no new share card` | NFR-35 | 바뀐 것 없이 두 번 돌리면 둘째 실행이 새로 만든 장수가 0이다 |

### 3.3 주소와 서버 HTML

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-117 every fixture post address is 200` | FR-117 | fixture 글 주소가 전부 200이다 |
| `FR-117 a draft post and an unknown slug are 404` | FR-117 | draft 글 주소와 없는 slug 주소가 404다 (2026-11-30 추가) |
| `FR-71 post HTML links previous and next in chapter order` | FR-71 | 서버 HTML의 이전·다음 링크가 장 순서와 같고 첫 글에 이전이, 끝 글에 다음이 없다. 4.1의 FR-71 행은 화면에 붙었는지를 본다 (2026-11-30 추가) |
| `FR-118 parent and category addresses are 200, also for an empty category` | FR-118 | 두 주소가 200이고 글 0편 카테고리 주소도 200이다 |
| `FR-119, NFR-19 post HTML holds the title and the last paragraph without JavaScript` | FR-119, NFR-19 | 받은 HTML에 본문 마지막 문단의 글자가 있다 |
| `FR-120 category HTML holds every post link of the category` | FR-120 | 받은 HTML에 그 카테고리 글 링크가 전부 있다 |
| `FR-57, FR-58 post HTML shows title, category, level, date and lastmod` | FR-57, FR-58 | fixture 글의 값과 HTML의 값이 같고, `lastmod` 있는 글에만 수정일이 있다 |
| `FR-174 post HTML shows the AI chip only for AI posts` | FR-174 | `aiGenerated: true` fixture 글의 HTML에만 표시가 있다 |
| `FR-66 post images are served from /static/images` | FR-66 | 이미지 요청이 200이다 |
| `FR-67 a post with SortVisualizer and SqlPlayground builds` | FR-67 | 두 컴포넌트를 쓴 fixture 글 주소가 200이다. 그려지는지는 4절이 본다 |
| `FR-138 built HTML links terms to the glossary address` | FR-138 | 용어 링크가 `/<locale>/glossary/#<slug>`를 가리킨다 |
| `FR-121 indexable pages carry one canonical` | FR-121 | 홈, 글, 상위 카테고리, 카테고리 HTML에 canonical이 하나이고 자기 주소다 |
| `FR-122 post HTML carries three alternate links` | FR-122 | alternate 세 개가 기대 주소와 같다 |
| `FR-133 post HTML has a title and the summary as description` | FR-133 | description이 frontmatter `summary`와 같다 |
| `FR-134 post HTML has og:title, og:description, og:url and og:image` | FR-134 | 네 메타가 있다 |
| `FR-226 post HTML has twitter:card summary_large_image` | FR-226 | 그 메타가 있다 |
| `FR-167 post HTML has BlogPosting JSON-LD` | FR-167 | `application/ld+json`에 제목, 발행일, 수정일, 주소가 있다 |
| `FR-168 page HTML links the current locale's feed` | FR-168 | `<link rel="alternate" type="application/rss+xml">`의 주소가 현재 언어 피드다 |
| `FR-125 robots.txt allows all and names the sitemap` | FR-125 | 응답에 `Sitemap:` 줄이 있다 |
| `FR-132 ads.txt equals the old blog's file` | FR-132 | 응답 본문이 `tests/fixtures/legacy/ads.txt`와 같다 |
| `FR-169 favicon is 200` | FR-169 | favicon 요청이 200이다. 모서리 픽셀의 alpha는 4절이 본다 |
| `FR-101, FR-158, FR-159, FR-160 tool window addresses are 200` | FR-101, FR-158, FR-159, FR-160 | `/<locale>/about/`, `/<locale>/playground/`, 언어 6개의 `/<locale>/playground/<lang>/`, `/<locale>/glossary/`가 200이다 |
| `FR-249, NFR-19 the privacy address serves the full policy in server HTML` | FR-249, NFR-19 | `/kr/privacy/`와 `/en/privacy/`가 200이고, JavaScript 없이 받은 HTML에 방침의 마지막 항목이 있다. `/en/` 쪽 본문에 한글이 없다. 사이트맵에는 이 주소가 없다 (SDD 4.10.11) |
| `FR-250 the policy HTML has the ten section titles` | FR-250 | 수집 항목, 수집 목적, 보유 기간과 파기, 정보를 받는 제3자, 처리를 맡긴 업체, 자동 수집 장치와 거부 방법, 국외 이전, 방문자의 권리와 행사 방법, 동의 선택이 기기에만 저장된다는 것, 책임자와 연락처의 제목이 있다 |
| `FR-251 the policy table lists exactly the tools of the collected list` | FR-251 | 방침 HTML의 표에 든 도구 이름과 `collected.ts`의 도구 이름이 같다 |
| `FR-252 the policy has the ad paragraph and the ad settings link` | FR-252 | 광고 문단이 있고 `https://www.google.com/settings/ads`로 가는 링크가 있다 |
| `FR-254 the policy shows its last updated date` | FR-254 | `YYYY-MM-DD` 날짜가 있고 `src/data/privacy/policy.ts`의 `PRIVACY_UPDATED` 값과 같다 (2026-12-01 변경, PR #80. 이전에는 방침 문안 frontmatter의 `updated`) |
| `FR-253 every page's server HTML links the policy address of its locale` | FR-253 | 홈과 글 주소의 서버 HTML에 `href`가 `/<locale>/privacy/`인 `a` 요소가 있다 |
| `FR-114 an unknown address is 404` | FR-114 | 없는 주소의 응답이 404다 |
| `DR-11 search and notices addresses carry robots noindex` | FR-123 | 검색 결과 주소와 공지사항 주소의 HTML에 robots `noindex`가 있고 두 주소가 사이트맵에 없다 (SDD 4.8.3) |

### 3.4 redirect

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-129 / redirects once by Accept-Language` | FR-129 | `ko-KR`이면 `Location`이 `/kr/`, `en-US`이거나 헤더가 없으면 `/en/`이고, 307 한 번이며 다음 응답이 200이다 |
| `FR-130 every legacy rule sample redirects with a single 308` | FR-130 | `tests/fixtures/legacy/`의 규칙별 표본 주소 176개가 308 한 번이고 `Location`이 규칙의 목적지다. 목적지가 fixture에 있는 표본은 다음 응답이 200이다. 나머지의 200은 8절에서 실제 콘텐츠로 본다 |
| `FR-131 projects redirects to the archive host` | FR-131 | 308이고 `Location`이 archive 주소다 |
| `FR-164 addresses without a locale get /kr in one 308` | FR-164 | `/about`, `/glossary`, `/blog/dev/git/`가 308 한 번이고 `Location`이 `/kr/...`이다 |
| `FR-165 page-number addresses redirect to the address without the page` | FR-165 | `/kr/page/2/`는 `/kr/`로, `/kr/blog/dev/git/page/2/`는 `/kr/blog/dev/git/`로 308 한 번이다 |

### 3.5 응답 헤더와 링크

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `NFR-4 fonts and images are cached for one year` | NFR-4 | 글꼴 파일과 이미지 응답에 `Cache-Control: max-age=31536000`이 있다 |
| `NFR-10 the CSP header lists only the allowed origins` | NFR-10 | 기본 빌드의 CSP 외부 출처가 giscus, Compiler Explorer, 방문 분석 도구뿐이다 |
| `NFR-13 no response sets a cookie` | NFR-13 | 홈, 글, 404, redirect, 데이터 파일 응답에 `Set-Cookie`가 0건이다 |
| `NFR-29 post responses carry the four security headers` | NFR-29 | `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options`가 있다 |
| `NFR-20 no internal link in the built site is broken` | NFR-20 | 사이트맵의 화면에서 모은 사이트 안 링크를 전부 요청해 4xx·5xx가 0건이다 |

### 3.6 광고 단위와 GA4 (빌드 두 벌)

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-229 the default build's server HTML has no ad slot and no AdSense script` | FR-229 | 광고 설정 값 없는 빌드의 글 HTML에 광고 단위 요소와 AdSense script가 0개다. 수락한 브라우저에서도 없는 것은 4.2가 본다 |
| `FR-149 the ad build's server HTML has no ad slot and no AdSense script` | FR-149 | 광고 빌드의 글 주소를 `fetch`로 받은 HTML에 광고 단위 요소와 AdSense script가 0개다. 서버는 방문자의 동의를 모르고, 광고 단위는 수락한 브라우저에서만 그려진다 (FR-259). 그려진 모양과 자리는 4.2가 본다 |
| `FR-190 no page turns on auto ads` | FR-190 | 광고 빌드의 모든 화면 HTML과 `.next/static`의 JavaScript 묶음에 `enable_page_level_ads`, `data-overlays`, `data-ad-frequency-hint`가 없다. 광고 요소는 브라우저에서 그려지므로 묶음도 본다. 계정 설정은 8절에서 눈으로 본다 |
| `NFR-10 the ad build adds the AdSense origin to the CSP` | NFR-10 | 광고 빌드의 CSP에만 AdSense 출처와 GA4 출처(SDD 9.1)가 있다 |
| `FR-263, FR-265 no server HTML carries the gtag script` | FR-263, FR-265 | 기본 빌드와 광고 빌드의 서버 HTML에 gtag script 요소가 0개다. 동의가 브라우저에만 있어 서버는 넣지 않는다 (SDD 4.10.13) |
| `FR-268 the policy mentions giscus, GitHub and the login session` | FR-268 | 방침 HTML에 giscus, GitHub, 로그인 세션을 말하는 문단이 있다 |

### 3.7 빌드 Job script (가짜 명령)

(2026-11-30 변경. 이전 제목은 "배포 명령 (가짜 명령)"이었고 `deploy/deploy.sh`의 빌드, 상태 확인, 전환, cache 비우기 순서와 노드 명령을 봤다. 표 밑에 지운 행을 적는다)

Linux에서만 돈다. 순서와 실패 처리만 본다. 실제 Job, rollout, 요청 무중단은 8절이 본다. 단계 번호는 SDD 4.9.2의 표다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-141 build.sh creates a Job from the blog-build CronJob and exits with its result` (2026-11-30 변경. 이전에는 `FR-141 deploy runs build, health check, switch and cache purge in order`였다) | FR-141 | 가짜 `kubectl`의 기록에 `create job --from=cronjob/blog-build`가 한 번 있고, 그 Job의 log를 따라간다. 가짜 Job이 `Complete`면 0으로, `Failed`면 0이 아닌 코드로 끝난다. Job이 끝난 뒤 Argo CD Application의 상태를 묻는다. 가짜 Application이 가짜 시계로 15분 동안 `Healthy`가 되지 않으면 그 상태를 찍고 0이 아닌 코드로 끝난다(SDD 4.9.2의 대기 한도. 2026-11-30 추가) |
| `FR-273 fetch takes the code sha from the last commit outside docs, spikes and markdown` (2026-11-30 추가) | FR-273 | 임시 저장소에 `src/` 커밋 하나와 그 뒤 `docs/`와 `README.md`만 바꾼 커밋 둘을 쌓으면 tag의 앞 7자가 `src/` 커밋의 sha다 (SDD 11.1) |
| `FR-273 the same code and content give the same tag and skip the build` (2026-11-30 추가) | FR-273 | 같은 저장소와 같은 콘텐츠 폴더로 두 번 돌리면 tag가 같다. 가짜 `crane`이 그 tag가 GHCR에 있다고 답하면 "바뀐 것 없음"을 찍고 0으로 끝나며 가짜 `npm`과 `buildctl`이 불리지 않는다 |
| `FR-274 the poll Job skips when the code sha matches latest-build` (2026-11-30 추가) | FR-274 | `BUILD_ONLY_IF_CODE_CHANGED=1`이고 가짜 `crane`이 준 `latest-build`의 `org.kibotos.code-sha` label이 `main`의 코드 sha7과 같으면 빌드하지 않고 0으로 끝난다. 다르면 4 ~ 7단계가 돈다. (2026-11-30 정정. 이전에는 4 ~ 6단계였다. 7단계는 push다) 그 값이 없는 `blog-build` Job은 콘텐츠만 바뀌어도 빌드한다 |
| `FR-275 a build waits until an earlier build Job finishes` (2026-11-30 추가) | FR-275 | 3단계가 공유 카드 cache 폴더의 같은 파일에 `flock`을 건다. 그 파일을 먼저 잡은 빌드 Pod가 놓기 전에는 4단계가 시작되지 않고, 놓은 뒤에 시작된다. (2026-11-30 변경. 이전에는 가짜 `kubectl`이 먼저 만들어진 빌드 Job을 두 번 "도는 중"으로, 셋째에 "끝남"으로 주면 3단계가 10초 간격으로 세 번 묻고, 기다리는 간격은 가짜 시계로 보며, 나중에 만들어진 Job은 기다리지 않는다고 적었다) |
| `FR-276 the image step gets the two previous images from latest-build and its prev label` (2026-11-30 추가) | FR-276 | 가짜 `crane`이 `latest-build`와 그 `org.kibotos.prev` label을 주면 두 image의 `.next/static`을 받는 호출이 그 둘이고, 가짜 `buildctl`에 넘긴 label `org.kibotos.prev`가 `latest-build`의 tag다. `latest-build`가 없으면 받는 호출이 없다 |
| `NFR-6 a failed build pushes nothing` (2026-11-30 변경. 이전에는 `NFR-6 deploy keeps the current release when the build fails`였다) | NFR-6 | 가짜 `npm run build`가 실패하면 0이 아닌 코드로 끝나고, 가짜 `buildctl`이 한 번도 불리지 않는다. 콘텐츠 검사의 오류 줄이 출력에 있다 |
| `NFR-6 a failed image build pushes neither the tag nor latest-build` (2026-11-30 변경. 이전에는 `NFR-6 deploy stops the new process when its health check fails`였다) | NFR-6 | 가짜 `buildctl`이 push 전에 실패하면 0이 아닌 코드로 끝나고 push 기록이 0건이다 (SDD 4.9.2의 6단계). tag push만 성공하고 `latest-build` push가 실패하면 경고 줄을 찍는다 (SDD 4.9.2의 7단계). (2026-11-30 정정. 이전에는 push 실패도 6단계였다) |

- (2026-11-30 삭제. 노드·release 구조가 없어졌다) `FR-238 deploy switches no node when one node fails its health check`, `NFR-37 deploy exits non-zero when nodes end on different releases`, `FR-239 node add lists the node only after its health check passes`, `FR-239 node add refuses a node whose Node.js major differs`, `FR-240 node remove stops cloudflared, then the processes, then unlists the node`, `FR-240 node remove --force refuses when the node is reachable`, `FR-240 node remove --force unlists an unreachable node without touching it`, `FR-241 status prints name, release and state per node`.
- (2026-11-30 삭제. 백업 실행과 마지막 성공 시각은 seren-infra로 갔다) `NFR-27 deploy warns when the last backup is older than 24 hours`. NFR-27의 측정은 seren-infra monitoring의 metric이고 8절 17이 본다.
- (2026-11-30 변경) `NFR-27 backup skips rclone when the content folder is missing or shrank by half`는 FR-284의 행으로 바꿔 3.10에 옮겼다. 검사 규칙은 블로그 몫이고 검사 script는 seren-infra에 있다.

### 3.8 레포 검사 스크립트

테스트 실행기가 아니라 CI의 `static` 작업이 돌리는 검사다 (7.1). 행의 이름은 검사 이름이다. 스크립트는 `scripts/`에 있다. 검사 방법은 표 아래에 적는다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `NFR-22 check:assets finds no picture, font or cursor missing from the asset list` | NFR-22 | `docs/assets.md`와 `public/`의 파일을 대조해 빠진 것이 0개다 |
| `NFR-23 check:test-names finds no test without a requirement ID` | NFR-23 | Vitest와 Playwright가 찍은 테스트 이름 중 요구사항 ID로 시작하지 않는 것이 0개다 |
| `NFR-32 check:strings finds no Hangul literal outside the dictionaries` | NFR-32 | 사전 파일 밖 컴포넌트 소스의 한글 문자열 리터럴이 0개다 |
| `DR-17 check:collected finds no CSP origin missing from the collected list` | FR-251 | 기본 빌드의 CSP와, 광고 설정 값과 GA4 측정 ID를 준 CSP의 외부 출처마다 `collected.ts`에 그 출처를 `origins`에 가진 도구의 줄이 있다. AdSense와 GA4의 줄이 여기서 확인된다. 없으면 0이 아닌 코드로 끝나고 출처가 출력된다 |
| `NFR-11 check:repo and gitleaks find no secret or internal address` | NFR-11 | gitleaks 0건, 사설 IP 대역과 tailnet 주소 패턴 0건이다 |

- `check:assets` (NFR-22): `public/`에서 git에 든 그림, 글꼴, 커서 파일만 본다. 빌드가 만드는 것(`public/og/`, `public/data/`, `feed.xml`, `en/feed.xml`, `tags/`, `en/tags/`, `sitemap.xml`, `static/images` 연결)은 뺀다 (SDD 2.1). 그 파일들은 콘텐츠에서 나온 것이라 자산 목록의 대상이 아니다.
- `check:strings` (NFR-32): 정규식이 아니라 TypeScript compiler API로 소스를 읽어 AST에서 찾는다. 보는 노드는 문자열 리터럴, template literal, JSX 안의 글자(JSXText), `aria-label`과 `title` 같은 JSX 속성 값이다. 주석은 AST에 없어서 걸리지 않는다. 대상은 `src/`에서 `src/i18n/`의 사전 파일을 뺀 것이다. `src/redirects/legacy.ts` 한 파일도 뺀다(디렉터리나 줄 단위가 아니다). 옛 블로그 주소 표라 화면에 그리지 않고, 한국어 slug 규칙이 늘 때마다 허용 줄을 더하는 것은 유지보수 부담이다. `src/`의 소스가 이 파일을 import하면 단위 테스트가 실패한다. (2026-11-30 추가, Claude 결정(블로그 Lead, 2026-11-30))
- `check:collected` (DR-17): `scripts/check-collected.ts`가 `contentSecurityPolicy`가 만든 값에서 외부 출처를 뽑아 `missingCollectedTools`에 넘긴다. 맞추는 기준은 도구 이름이 아니라 `CollectedItem`의 `origins`다. 광고 설정 값과 GA4 측정 ID를 준 경우와 안 준 경우를 둘 다 본다. 외부 출처를 더하고 목록을 안 고친 PR이 여기서 실패한다. CSP에 출처가 드러나지 않는 수집은 이 검사가 못 본다 (1.5).
- `check:repo` (NFR-11): git에 든 파일 전체(문서와 테스트 포함)에서 다음 패턴을 찾는다. `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10`(tailnet이 쓰는 대역)에 드는 IPv4 주소와 `.ts.net`으로 끝나는 이름이다. 문서에 예시로 적어야 하는 값은 `scripts/check-repo.allow`에 파일 경로와 값을 한 줄씩 적어 허용하고, 이 파일을 고치는 PR은 리뷰에서 줄마다 본다.
- gitleaks (NFR-11): PR에서는 그 PR의 커밋 범위를, `main` push에서는 전체 이력을 본다. 전체 이력을 보려면 checkout이 `fetch-depth: 0`이어야 한다. 규칙과 허용 목록은 `.gitleaks.toml` 하나에 둔다.
- 패턴으로 못 잡는 것: 알려진 접미사가 없는 내부 host 이름(기기 이름, 사설 DNS 이름)은 어떤 패턴에도 걸리지 않는다. 이것은 PR 리뷰에 기댄다. NFR-11의 "0건"은 위 패턴과 gitleaks 규칙에 대한 것이다.

### 3.9 container image (2026-11-30 추가)

Docker가 있는 Linux에서 돈다 (`npm run test:image`). image는 fixture 콘텐츠의 기본 빌드로 만든 것 하나다. container는 `--read-only`와 `/app/.next/cache` tmpfs로 띄워 cluster의 `readOnlyRootFilesystem`(SDD 4.9.8)과 맞춘다. 콘텐츠 폴더와 환경 변수 파일은 mount하지 않는다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-272 the image serves the fixture posts without a content mount` | FR-272, DR-16 | 콘텐츠 폴더 mount 없이 띄운 container에 fixture 글 주소, 홈, `/data/posts.json`을 `curl`하면 200이다. image의 파일 목록에 콘텐츠 폴더의 `.mdx` 원본이 0개다 (SDD 4.9.1) |
| `FR-272 the container serves the home page with no mount and holds no mdx` (2026-11-30 추가. 위 행 중 순서 2의 콘텐츠 읽기 없이 볼 수 있는 몫이다) | FR-272, DR-16 | 콘텐츠 폴더 mount 없이 띄운 container의 mount 목록이 비어 있고, `/kr/`와 `/en/`이 200이며, `/app` 아래(`node_modules` 밖)에 `.mdx` 파일이 0개다 |
| `FR-279 the container listens on one port only` | FR-279 | `/kr/`를 container port 3000(SDD 10.2)으로 받으면 200이고, container 안에서 listen 중인 TCP port 목록이 3000 하나다 |
| `FR-280 the health URL answers 200 only once the server is ready` | FR-280 | container를 띄운 순간부터 1초 간격으로 health URL(`/kr/`)을 부르면 첫 200 전의 응답은 전부 연결 실패나 200이 아닌 코드이고, 첫 200 뒤 fixture 글 주소도 200이다. liveness 경로 `/healthz.txt`는 200이고 `Cache-Control: no-store`다 (SDD 4.9.3) |
| `FR-280 the liveness path answers 200 with no-store` (2026-11-30 추가. 위 행의 끝 문장을 따로 뗐다. 위 행은 첫 200 전후의 순서만 본다) | FR-280 | `/healthz.txt`가 200이고 `Cache-Control: no-store`다 (SDD 4.9.3) |
| `NFR-39 node in the image is major 24` | NFR-39 | container 안 `node --version`의 major가 24다 |
| `NFR-42 no image layer holds a secret` | NFR-42 | `docker save`로 받은 image의 layer를 전부 풀어 놓은 폴더에 gitleaks를 돌려 0건이다. 레포의 `.gitleaks.toml` 규칙을 쓴다. 빌드에 넣은 가짜 beacon token은 공개 값의 자리라 허용 목록에 그 값 하나만 둔다 |
| `NFR-42 the container runs as a non-root user` | NFR-42 | container 안 `id -u`가 0이 아니다. 루트 파일 시스템이 읽기 전용인 상태에서 위 행들이 통과한다 |
| `NFR-44 the container writes no request line to stdout` | NFR-44 | 표지 경로(테스트가 만든 임의 문자열이 든 주소) 하나를 요청한 뒤 container log 전체에 그 문자열이 0건이다 |

- NFR-42 행의 허용 목록 (2026-11-30 추가, Claude 결정(블로그 Lead, 2026-11-30)): 가짜 beacon token 말고 둘을 더 허용한다. 하나는 Next.js가 빌드마다 새로 만드는 무작위 키가 든 `.next/prerender-manifest.json`, `.next/server/preview-props.json`(preview·draft mode 키), `.next/server/server-reference-manifest.json`(Server Actions 암호화 키)다. 허용은 이 경로들의 `generic-api-key` 규칙에만 걸고, 2.8의 `NFR-42 the source uses neither draft mode nor server actions`가 두 기능을 쓰지 않는 것을 지킨다. 블로그는 draft mode도 Server Actions도 쓰지 않아 public image에 들어 있어도 쓰이는 곳이 없다. 다른 하나는 base image의 `/usr/local/include/node/v8-internal.h`(Node.js C++ 헤더)로, 레포가 만든 파일이 아니다. gitleaks 기본 규칙은 `node_modules/`를 건너뛴다. 2026-11-30 로컬에서 잰 실제 검사량은 30.7 MB다.
- 이 image는 직전 image가 없는 첫 빌드라 옛 chunk(FR-276)를 담지 않는다. 옛 chunk는 2.8과 3.7이 함수와 순서로, 8절 34가 실제 빌드 셋으로 본다.
- CI의 image는 push하지 않는다. GHCR push, 실제 콘텐츠의 image, BuildKit rootless로 만든 image는 8절 31이 본다. CI는 Docker Buildx, cluster는 BuildKit rootless라 builder 설정은 다르고 `Dockerfile`은 같다 (SDD 12.1).

### 3.10 contract 대조 (2026-11-30 추가)

seren-infra 레포 `main`의 `projects/kibotos-blog/`를 읽는다 (`npm run check:contract`, `npm run test:contract`). 블로그 레포에 manifest 사본은 없다 (1.2). seren-infra에 그 폴더가 아직 없으면 이 절은 전부 실패한다 (7.2).

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-281 check:contract finds no env or Secret name outside the SDD 10 table` | FR-281 | 블로그 Deployment, 빌드 Job 틀(CronJob 둘), cache 비우기 Job, `values.yaml`에서 모은 env 이름, Secret 이름과 key 이름의 집합을 SDD 10.1 표와 대조해 빠진 것과 남는 것이 0개다. 다르면 0이 아닌 코드로 끝나고 이름을 찍는다 |
| `FR-279, FR-280 the Deployment uses the contract port and health URL` | FR-279, FR-280 | Deployment의 container port가 3000 하나이고, readiness probe 경로가 `/kr/`, liveness probe 경로가 `/healthz.txt`다 (SDD 10.2) |
| `FR-282 the build Job runs on the content node and mounts content read-only` | FR-282 | 빌드 Job 틀이 콘텐츠 노드 label(SDD 10.2)이 붙은 노드에만 뜬다: Job의 `nodeSelector`(SDD 4.9.2)가 그 label이고, 콘텐츠 PVC가 묶인 PersistentVolume의 node affinity가 같은 노드를 가리킨다. SRS 검증과 SDD 둘 다 `nodeSelector`다 (2026-11-30 변경. 이전에는 "SRS 검증은 node affinity가 그 label이고 SDD는 nodeSelector로 적었다. 둘 다 본다"였다. SRS를 SDD에 맞췄다). 콘텐츠 volume의 `volumeMounts`와 PVC 참조가 둘 다 `readOnly: true`다. Job 안에서 쓰기가 실패하는지는 8절 31이 본다 |
| `FR-283 the share card cache is a persistent volume claim` | FR-283 | 빌드 Job 틀의 `OG_CACHE_DIR`이 가리키는 mount가 PVC `blog-og-cache`이고 `emptyDir`가 아니다. 빌드 사이에 파일이 남는지는 8절 31이 본다 |
| `FR-275 the build CronJobs forbid concurrent runs` | FR-275 | 두 CronJob이 `concurrencyPolicy: Forbid`이고 `blog-build`가 `suspend: true`다. CronJob 밖에서 만든 Job끼리의 순서는 3.7이 본다 |
| `NFR-41, NFR-40 the Deployment keeps two replicas and a PodDisruptionBudget` | NFR-41, NFR-40 | replica 2, `RollingUpdate`의 `maxUnavailable: 0`, PDB `maxUnavailable: 1`, `preStop`이 있다 (SDD 4.9.8). 값만 보는 행이고 요청이 실패하지 않는지는 8절 37, 38이 본다 |
| `NFR-42 the push token reaches only the push container` (2026-11-30 정정. 이전에는 `the image container`였다) | NFR-42 | Secret `ghcr-push`를 mount하거나 env로 받는 container가 빌드 Job의 `push` 하나다. `image` container, init container, 블로그 Deployment, cache 비우기 Job에는 없다 |
| `NFR-44 the contract turns off access logs and L7 flows` | NFR-44 | `values.yaml`의 `route.accessLog`와 `route.l7Flow`가 둘 다 `false`다. 실제로 꺼졌는지는 8절 42가 본다 |
| `FR-284 the backup check refuses a missing, unmarked or halved content folder` (2026-11-30 변경. 이전에는 3.7의 `NFR-27 backup skips rclone when the content folder is missing or shrank by half`였고 `deploy/backup.sh`를 봤다) | FR-284, NFR-27 | seren-infra 레포의 백업 검사 script(경로는 seren-infra SDD)를 fixture를 복사한 임시 폴더로 돌린다. 폴더가 없을 때, `category-tree.json`이 없을 때, 직전 성공 수를 fixture `.mdx` 수로 두고 `.mdx`를 절반 넘게 지웠을 때 0이 아닌 코드로 끝난다. 그대로인 폴더와 직전 성공 기록이 없는 첫 실행은 0이다. Drive 쪽 파일 수가 그대로인지는 8절 17이 본다 |
