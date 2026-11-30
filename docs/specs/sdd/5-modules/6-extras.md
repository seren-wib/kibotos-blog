### 5.6 부가 화면, 점검 화면, 빌드 (2026-11-30 변경. 이전에는 "부가 화면, 점검 화면, 노드")

2026-11-29 추가. 4.10, 4.11.6, 4.12, 4.9의 함수와 컴포넌트다 (2026-11-30 변경. 이전에는 4.9.6). 폴더가 여럿이라 소절마다 폴더를 적는다.

#### 5.6.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `Notice` | `{ id, type: 'maintenance' \| 'update', title, date, start: string \| null, end: string \| null, html }` | FR-142, FR-204 |
| `NoticeRef` | `{ id, title, date }`. `ShellData.notices`의 항목 | FR-143, FR-197 |
| `MenuItem` | `{ id, label, href?: string, bold?: boolean, checked?: boolean, separator?: boolean, children?: MenuItem[], run?: () => void }` (2026-12-01 보강, PR #81·#105) | FR-145, FR-146 |
| `IconOrder` | `'default' \| 'name'` | FR-213 |
| `AdPosition` | (2026-11-29 같은 날 뺌. 광고 자리가 본문 끝 하나라 타입이 필요 없다) | FR-149 |
| `NodeStatus` | (삭제, 2026-11-30, 노드 상태 명령이 없어졌다. Pod 상태는 Argo CD와 kubectl로 본다) | FR-241 (삭제) |

#### 5.6.2 `src/content/notices.ts`

##### getNotices

- 시그니처: `getNotices(locale: Locale): Promise<Notice[]>`
- 반환·예외: 그 언어 공지 전부, 발행일 내림차순. frontmatter가 틀리면 파일 이름을 담아 던진다.
- 요구사항: FR-204, FR-205

##### parseNoticeFrontmatter

- 시그니처: `parseNoticeFrontmatter(raw: unknown, file: string): NoticeFrontmatter`
- 반환·예외: 검사한 값. 필수 값이 없거나 `type`이 틀리거나 `start`, `end`가 짝이 안 맞으면 던진다.
- 요구사항: FR-204, FR-205

#### 5.6.3 `src/features/notices/`

##### loadNotices

- 시그니처: `loadNotices(locale: Locale): Promise<Notice[]>` (`noticesStore.ts`)
- 반환·예외: `/data/<locale>/notices.json`의 내용. 한 번 받으면 메모리 것을 돌려준다. 못 받으면 던진다.
- 요구사항: FR-142

##### unreadNotices

- 시그니처: `unreadNotices(refs: NoticeRef[], readIds: string[], today: string): NoticeRef[]` (`unread.ts`)
- 반환·예외: 발행일이 `today`부터 30일 안이고 `readIds`에 없는 것. 발행일 내림차순. 던지지 않는다.
- 요구사항: FR-143, FR-197, FR-201

##### readIds, markAllRead

- 시그니처: `readIds(storage: Storage, locale: Locale): string[]`, `markAllRead(storage: Storage, locale: Locale, refs: NoticeRef[]): void` (`unread.ts`)
- 반환·예외: `notices-read:<locale>`의 id 배열. 값이 없거나 JSON이 아니면 빈 배열. 쓰기에 실패해도 던지지 않는다.
- 요구사항: FR-200

##### formatRange

- 시그니처: `formatRange(start: string, end: string, timeZone: string): string` (`time.ts`)
- 반환·예외: 그 시간대의 `YYYY-MM-DD HH:MM ~ HH:MM`. 끝의 날짜가 다르면 끝에도 날짜를 붙인다.
- 요구사항: FR-196

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `NoticesWindow` | 공지 목록, 종류 칩, 펼치기와 접기, 0건 문구. 열릴 때 `markAllRead` | FR-142, FR-195, FR-196, FR-200, FR-202 |
| `NoticeBell` (`src/shell/`) | 트레이의 종 버튼과 점 | FR-143, FR-194 |
| `NoticeBubble` (`src/shell/`) | 트레이 위 말풍선, 닫기 버튼 | FR-197 ~ FR-199 |

#### 5.6.4 `src/shell/` (부팅 화면, 우클릭 메뉴)

##### bootInitScript

- 시그니처: `bootInitScript(): string` (`boot.ts`)
- 반환·예외: `<head>`에 넣을 inline script 문자열. `boot-seen`이 없고 모션 줄이기가 아니면 `<html data-boot>`를 붙이고 `boot-seen`을 쓰며, 1500 ms 뒤나 첫 `pointerdown`에 뗀다. 저장소를 못 읽으면 아무것도 하지 않는다.
- 요구사항: FR-144, FR-207 ~ FR-211

##### menuPosition

- 시그니처: `menuPosition(point: { x: number; y: number }, size: { w: number; h: number }, viewport: { w: number; h: number }): { x: number; y: number }` (`menu.ts`)
- 반환·예외: 메뉴의 왼쪽 위 좌표. 네 변이 viewport 안에 들어오게 당긴 값. 던지지 않는다.
- 요구사항: FR-216

##### sortIcons

- 시그니처: `sortIcons(icons: IconRef[], order: IconOrder, locale: Locale): IconRef[]` (`menu.ts`)
- 반환·예외: `default`면 받은 순서, `name`이면 `Intl.Collator(locale)`로 이름순. 새 배열을 돌려준다.
- 요구사항: FR-213

##### iconPath

- 시그니처: `iconPath(icon: IconRef, locale: Locale): string` (`menu.ts`)
- 반환·예외: 그 아이콘이 여는 창의 주소. 주소가 없는 창은 `/<locale>/`.
- 요구사항: FR-218

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `BootScreen` | 부팅 화면 마크업. server component. 상태가 없다 | FR-144 |
| `MenuList` | 메뉴 항목과 하위 메뉴 그리기. `DropdownMenu`와 `ContextMenu`가 같이 쓴다 | FR-102, FR-107, FR-145, FR-146 |
| `ContextMenu` | 좌표에 뜨는 메뉴, 바깥 클릭으로 닫기 | FR-145, FR-146, FR-212, FR-215, FR-216, FR-242 ~ FR-246 |
| `InfoDialog` (`src/features/info/`) | 정보와 속성 대화상자 | FR-214, FR-219 |

#### 5.6.5 `src/features/posts/`, `src/features/post/` (NEW! 표시, 광고 단위)

`useNow`(`src/shell/clock.ts`)는 방문자 기기의 지금 시각을 분 단위로 내려 주는 hook이다. 트레이 시계, NEW! 표시, 안 읽은 공지, 동의 카드의 1년 계산이 같은 값을 쓴다 (DR-10).

##### isNew

- 시그니처: `isNew(date: string, today: string): boolean` (`posts/new.ts`)
- 반환·예외: 두 `YYYY-MM-DD`가 같으면 참.
- 요구사항: FR-147

(2026-11-29 같은 날 뺌: `inArticleAdIndex`. 본문 안 광고를 없앴다.)

##### adConfig

- 시그니처: `adConfig(): { client: string; slot: string } | null` (`post/ads.ts`)
- 반환·예외: 게시자 ID와 본문 끝 단위 ID. 둘 중 하나라도 없으면 `null`.
- 요구사항: FR-229

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `NewBadge` | NEW! 표시와 두 애니메이션 | FR-147, FR-221 |
| `AdSlot` | 동의가 `accepted`이고 광고 설정 값이 있을 때만 그린다. "광고" 표시, 정사각형 `ins.adsbygoogle`, script 상태(`ads.ts`)를 같이 보기, 보일 때 `push`, 못 받으면 접기 | FR-149, FR-228 ~ FR-231, FR-259, FR-269 |

#### 5.6.6 `src/seo/og.ts`, `scripts/generate-og.ts`

##### ogFileName

- 시그니처: `ogFileName(post: { locale: Locale; slug: string; title: string; categoryLabel: string }, renderKey: string): string`
- 반환·예외: `<slug>-<hash 8자>.png`. `renderKey`는 틀 버전, 글꼴 파일의 hash, `satori`와 `@resvg/resvg-js` 버전을 이은 문자열이다. 같은 입력이면 같은 이름.
- 요구사항: FR-148, FR-225

##### wrapTitle

- 시그니처: `wrapTitle(title: string, measure: (text: string) => number, maxWidth: number, maxLines: number): string[]`
- 반환·예외: 폭을 넘지 않는 줄들. 줄 수가 `maxLines`를 넘으면 마지막 줄 끝을 `…`로 바꾼다.
- 요구사항: FR-247

##### generateOgImages

- 시그니처: `generateOgImages(posts: Post[], cacheDir: string, outDir: string): Promise<{ created: number; copied: number }>`
- 반환·예외: 새로 만든 장수와 cache에서 복사한 장수. 그리기에 실패하거나 만든 파일이 300 KB를 넘으면 던진다.
- 요구사항: FR-148, FR-224, NFR-34, NFR-35

#### 5.6.7 `src/scene/` (달토끼)

`SceneProvider`(컴포넌트)는 달을 누른 횟수와 `rabbit`을 메모리에 갖고 `useScene().moonClick(point)`을 내준다. `Backdrop`과 `ShellProvider`를 함께 감싼다 (FR-189).

##### moonHit

- 시그니처: `moonHit(point: { x: number; y: number }, view: View, theme: 'light' | 'dark'): boolean` (`geometry.ts`)
- 반환·예외: 밤 장면이고 viewport 좌표 `point`가 달 원판 안이면 참. 낮 장면이면 언제나 거짓.
- 요구사항: FR-189, FR-222

#### 5.6.8 `src/maintenance/` (2026-11-30 변경. 이전에는 `workers/maintenance/`였고 `handle`, `fallbackRequest`, `restoreLocation`, `isOriginDown`, `maintenanceResponse`, `maintenanceLocale`, `renderMaintenancePage`가 있었다. 요청 처리와 점검 화면은 seren-infra 공용 점검 Worker로 갔고, 대비 hostname 함수 둘은 장애 대비 노드와 함께 없어졌다. 4.12)

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `MaintenanceRules` | `{ localePrefixes: string[], defaultLocale: Locale, nonPagePrefixes: string[], nonPageHeaders: string[] }`. seren-infra 점검 Worker 설정의 블로그 몫 (`rules.ts`의 `rules`). 키 이름은 그 Worker 설정을 따른다 | FR-285, FR-286 |

##### isPageRequest

- 시그니처: `isPageRequest(rules: MaintenanceRules, request: Request): boolean` (`rules.ts`)
- 반환·예외: 경로의 마지막 조각에 점이 없고, `rules.nonPagePrefixes` 아래가 아니며, `rules.nonPageHeaders`의 헤더가 없으면 참. 블로그 레포에서 규칙을 표본 주소로 검증하는 데 쓴다.
- 요구사항: FR-286

(2026-11-30 뺌: `maintenanceLocale`, `renderMaintenancePage`. 점검 화면의 언어 선택과 HTML은 seren-infra가 갖는다. 4.12.3)

##### buildMaintenance

- 시그니처: `buildMaintenance(outDir: string): Promise<void>` (`scripts/build-maintenance.ts`)
- 반환·예외: `outDir`에 `config.json`(`rules`)을 쓴다. 쓰기 실패는 던진다.
- 요구사항: FR-285, FR-286

#### 5.6.9 `deploy/` (2026-11-30 변경. 이전 제목은 "`deploy/` (노드)"였고 `deploy`, `deploy node add`, `deploy node remove`, `deploy node remove --force`, `deploy status`, `deploy/backup.sh`가 있었다. 노드 명령은 FR-238 ~ FR-241과 함께 삭제했고, 백업 script는 seren-infra로 옮겼다)

shell script와 빌드 Job 안에서 도는 script라 함수 대신 명령으로 적는다.

| 명령 | 책임 | 요구사항 |
| --- | --- | --- |
| `deploy/build.sh` | 운영자 명령. `blog-build` CronJob 틀로 빌드 Job을 만들고 log를 따라간 뒤, 블로그 Application이 새 tag로 `Healthy`가 될 때까지 기다린다 (4.9.2) | FR-141 |
| `deploy/build/fetch.sh` | 빌드 Job 1 ~ 3단계: clone, tag 만들기, 공유 카드 cache 파일에 `flock`으로 기다리기, 같은 tag면 건너뛰기 (2026-11-30 변경. 이전에는 "앞 Job 기다리기"만 적었다) | FR-273, FR-274, FR-275 |
| `deploy/build/content-hash.mjs` | 콘텐츠 폴더의 hash7. 같은 내용이면 같은 값 | FR-273 |
| `deploy/build/build.sh` | 빌드 Job 4 ~ 5단계: `npm ci`, `npm run build`, `static-own.txt`, `npm prune`, 직전 image 둘 정하기 | FR-272, FR-276, NFR-6 |
| `deploy/build/merge-static.mjs` | 직전 image의 `static-own.txt`에 적힌 파일을 덮어쓰지 않고 복사 | FR-276 |
| `deploy/build/image.sh` | 빌드 Job 6단계: BuildKit으로 image를 만들어 작업 폴더에 OCI tar로 남긴다. push하지 않고 Secret `ghcr-push`를 받지 않는다 (2026-11-30 정정. 이전에는 6단계가 image를 만들고 tag와 `latest-build`로 push한다고 적었다) | FR-272 |
| `deploy/build/push.sh` | 빌드 Job 7단계: 6단계의 OCI tar를 tag와 `latest-build`로 GHCR에 push한다. Secret `ghcr-push`는 이 단계만 받는다 (2026-11-30 추가) | FR-272, NFR-42 |
| `deploy/build/hold-lock.sh`, `common.sh`, `code-sha.mjs`, `image-labels.mjs`, `post-count.mjs`, `static-own.mjs`, `direct.mjs` | 빌드 Job 공용 헬퍼: `flock` 유지 sidecar, 공통 shell 헬퍼, 코드 sha7·label·글 수·자체 static 목록·직접 실행 가드 (2026-12-01 추가, PR #93) | FR-273 ~ FR-276 |
| `deploy/purge-and-warm.mjs` | cache 비우기 Job: zone cache 전부 비우기, 사이트맵 주소와 데이터 파일 받기 (4.9.9) | FR-277 |
| `scripts/check-contract.ts` | seren-infra `projects/kibotos-blog/`의 env, Secret 이름과 10절 표 대조 (4.9.11) | FR-281 |
| `scripts/check-edge.ts` | Cloudflare API로 받은 블로그 hostname의 규칙과 zone 값을 `deploy/cloudflare.yaml`과 대조 (4.9.3). 시험용 hostname의 규칙은 hostname 조건을 뺀 나머지로 대조한다 (2026-11-30 추가) | FR-287, NFR-43, NFR-45 (2026-11-30 추가) |

#### 5.6.10 `src/data/privacy/`, `src/features/privacy/` (2026-11-29 추가)

| 타입, 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `CollectedItem` | `{ tool, data, where, purpose, consent: 'none' \| 'required', origins: string[] }`. SRS 6.4의 한 줄. `origins`는 그 도구의 CSP 출처 | DR-17, FR-251 |
| `collected` (`collected.ts`) | `CollectedItem[]`. 수집하는 데이터 목록의 원본 | DR-17 |
| `PrivacyWindow` | 방침 문안, 고친 날짜, `collected`로 그린 표 | FR-249 ~ FR-252, FR-254 |

##### missingCollectedTools

- 시그니처: `missingCollectedTools(cspOrigins: string[], items: CollectedItem[]): string[]` (`scripts/check-collected.ts`)
- 반환·예외: CSP의 외부 출처 중 `items`에 그 도구의 줄이 없는 것. 비어 있지 않으면 검사가 실패한다.
- 요구사항: DR-17

#### 5.6.11 `src/shell/consent.ts`, `ConsentProvider.tsx` (2026-11-29 추가)

| 타입, 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `Consent` | `'unset' \| 'accepted' \| 'rejected'` | FR-255 ~ FR-258 |
| `ConsentProvider` | 뜬 뒤 저장 값을 읽어 상태를 context로 내려 준다. `useConsent()` | FR-259, FR-260 |
| `ConsentCard` | 선택 전에만 보이는 카드. 설명, 방침 링크, 수락, 거부 | FR-255 ~ FR-258, FR-262 |

##### readConsent

- 시그니처: `readConsent(storage: Storage, today: string): Consent`
- 반환·예외: `consent` 값의 `choice`. 값이 없거나 JSON이 아니거나 저장소를 못 읽으면 `unset`. `choice`가 거부이고 `date`가 `today`보다 1년 넘게 앞서도 `unset`.
- 요구사항: FR-255 ~ FR-258, FR-270

##### writeConsent, clearConsent

- 시그니처: `writeConsent(storage: Storage, choice: 'accepted' | 'rejected', today: string): void`, `clearConsent(storage: Storage): void`
- 반환·예외: `consent`에 `{ choice, date }`를 쓰거나 지운다. 쓰기에 실패해도 던지지 않는다.
- 요구사항: FR-257, FR-258, FR-261

##### removeAnalyticsCookies

- 시그니처: `removeAnalyticsCookies(cookies: { names(): string[]; remove(name: string, options: { domain?: string; path: string }): void }, domain: string): void`
- 반환·예외: 이름이 `_ga`이거나 `_ga_`로 시작하는 쿠키를 host에만 걸린 것과 `domain`에 걸린 것 둘 다 `path: '/'`로 지운다. 쿠키를 다루는 것을 인자로 받아 테스트가 가짜를 넣는다. 셸이 뜰 때 동의 상태가 `accepted`가 아니면 부른다.
- 요구사항: FR-261, NFR-30

#### 5.6.12 `src/shell/Ga4.tsx` (2026-11-29 추가)

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `Ga4` | 측정 ID가 있고 동의가 `accepted`일 때 gtag script를 한 번 붙이고 `js`와 `config`를 한 번씩 부른다. 그 밖에는 `gtag`를 부르지 않는다 | FR-260, FR-263, FR-265, FR-266 |

(2026-11-29 같은 날 뺌: `ga4Location`. 화면 조회를 GA4의 자동 측정에 맡기고 검색어를 떼지 않기로 했다.)

##### reachedDepth

- 시그니처: `reachedDepth(scrollTop: number, clientHeight: number, scrollHeight: number, ratio: number): boolean` (`src/features/post/scrollDepth.ts`)
- 반환·예외: `scrollTop + clientHeight`가 `scrollHeight * ratio` 이상이면 참. `scrollHeight`가 `clientHeight` 이하(스크롤이 없는 글)여도 참.
- 요구사항: FR-271

`useScrollDepth`(hook)와 이를 감싸는 `PostScrollDepth` 컴포넌트(`src/features/post/PostScrollDepth.tsx`, 2026-12-01 보강, PR #90)는 글 창의 스크롤 영역에서 `reachedDepth`가 처음 참이 될 때 GA4 스크롤 이벤트를 한 번 보낸다. 동의가 `accepted`이고 측정 ID가 있을 때만이다 (FR-271).
