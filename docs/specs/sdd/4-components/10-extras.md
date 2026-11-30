### 4.10 부가 화면 (FR-142 ~ FR-149, FR-190 ~ FR-221, FR-224 ~ FR-231, FR-242 ~ FR-247, FR-249 ~ FR-271)

(2026-11-29 변경. 이전에는 제목이 "부가 화면 (2차)"였고, 1차 설계가 막지 않게 잡아 둔 자리만 표 하나로 적었다. 차수를 없애고 기능마다 소절을 채웠다. 달토끼는 바탕 장면 부품(4.11.6)에, 점검 화면은 4.12에 있다.)

| 항목 | 내용 |
| --- | --- |
| 책임 | 공지사항 창과 안 읽은 공지 표시, 부팅 화면, 우클릭 메뉴와 정보·속성 대화상자, NEW! 표시, 글마다 공유 카드 이미지, 광고 단위 |
| 제공 인터페이스 | client 창 `notices`(주소 `/<locale>/notices/`), 대화상자 `info`, 정적 데이터 파일 `/data/<locale>/notices.json`, 이미지 `/og/<locale>/<slug>-<hash>.png`, 컴포넌트 `BootScreen`, `ContextMenu`, `NewBadge`, `AdSlot`. FR-142 ~ FR-149, FR-190 ~ FR-221, FR-224 ~ FR-231, FR-242 ~ FR-247. 사용사례: UC-11, UC-13 |
| 의존 | 창 관리자, 셸, 글 찾기와 읽기, 콘텐츠 파이프라인, 주소와 검색 색인 |
| 구현 모듈 | `src/features/notices/`(`NoticesWindow.tsx`, `noticesStore.ts`, `unread.ts`, `time.ts`), `src/shell/BootScreen.tsx`, `boot.ts`, `ContextMenu.tsx`, `MenuList.tsx`, `menu.ts`, `NoticeBell.tsx`, `NoticeBubble.tsx`, `src/features/info/`, `src/features/posts/NewBadge.tsx`, `new.ts`, `src/features/post/AdSlot.tsx`, `ads.ts`, `src/content/notices.ts`, `scripts/generate-og.ts`, `src/seo/og.ts` |

#### 4.10.1 구성

| 기능 | 어디서 도는가 | 데이터 |
| --- | --- | --- |
| 공지사항 | 빌드(읽기, 검사, 데이터 파일), 브라우저(창, 종, 말풍선) | 콘텐츠 폴더 `notices/`, `ShellData.notices`, `/data/<locale>/notices.json`, localStorage `notices-read:<locale>` |
| 부팅 화면 | 브라우저. 서버 HTML에 숨긴 채로 들어 있고 inline script가 보이게 한다 | sessionStorage `boot-seen` |
| 우클릭 메뉴 | 브라우저 | 없음. 아이콘 정렬은 메모리 |
| NEW! 표시 | 브라우저 | `PostMeta.date`, 방문자 기기의 오늘 날짜 |
| 공유 카드 이미지 | 빌드 | 글 제목, 카테고리 이름, cache 폴더 |
| 광고 단위 | 빌드(자리), 브라우저(AdSense script) | 광고 설정 값 (10절) |

#### 4.10.2 공지 읽기와 데이터 파일 (FR-204 ~ FR-206)

- 경로: 빌드의 `check:content`와 `generate` 단계.
- 입력: `<CONTENT_DIR>/notices/<locale>/<file>.mdx`. 형식은 6.6에 있다.
- 처리: `getNotices(locale)`이 파일을 읽어 frontmatter를 `zod` 스키마로 검사하고 발행일 내림차순(같은 날은 id 내림차순)으로 세운다. id는 파일 이름에서 `.mdx`를 뗀 것이다. 본문은 글과 달리 컴포넌트를 쓰지 않는 markdown으로 읽어(`format: 'md'`, `remark-gfm`만) 빌드 때 HTML 문자열로 그린다. markdown으로 읽으면 본문의 JavaScript 표현식이 실행되지 않고, 글용 컴포넌트 표와 용어사전을 공지가 끌고 오지 않는다. 용어 링크 플러그인은 걸지 않는다.
- 응답: `generate` 단계가 `/data/<locale>/notices.json`을 쓴다 (6.4). 셸에는 `ShellData.notices`로 최신 20개의 `{ id, title, date }`만 실린다. 종의 점과 말풍선은 이것만으로 그려지고, 본문이 든 파일은 공지사항 창을 열 때 받는다.
- 오류: `title`, `date`, `type`이 없거나 `type`이 `maintenance`, `update`가 아니면 `check:content`가 파일 이름과 함께 실패한다 (FR-205). `start`와 `end`는 시간대가 붙은 ISO 8601 시각이어야 하고, 둘 중 하나만 있거나 `end`가 `start`보다 앞서면 같은 검사가 실패한다.
- 공지는 `getPosts`가 읽는 `blog/` 아래에 없으므로 `posts.json`, `search.json`, 피드, 사이트맵을 만드는 코드가 공지를 볼 길이 없다 (FR-206). 공지의 HTML은 운영자가 쓴 것이라 그대로 그린다 (9.4).

#### 4.10.3 공지사항 창 (FR-142, FR-195, FR-196, FR-202, FR-203)

- 경로: 창 관리자의 `open('notices')`. 주소는 `/<locale>/notices/`다 (4.1.1).
- 입력: `/data/<locale>/notices.json`.
- 처리: `NoticesWindow`가 `loadNotices(locale)`로 파일을 받아 목록을 그린다. 줄을 누르면 그 줄의 `expandedId`가 바뀌어 본문이 펼쳐지거나 접힌다 (FR-195). 한 번에 하나만 펼친다. 점검 공지의 `start`, `end`는 `formatRange(start, end, timeZone)`가 방문자 기기 시간대로 바꾼다 (FR-196). 시작과 끝의 날짜가 다르면 끝에도 날짜를 붙인다.
- 응답: 줄마다 종류 칩, 제목, 발행일. 0개면 "공지가 없어요" (FR-202).
- 오류: 파일을 못 받으면 받기 실패 화면(SCR-12-03)이다.
- 주소로 직접 들어오면 서버 HTML에 `ShellData.notices`의 제목 목록으로 첫 상태를 그린다 (4.1.3의 방식). 이 주소는 사이트맵에 넣지 않고 `noindex`를 건다 (DR-11, 12.1).

#### 4.10.4 안 읽은 공지 (FR-143, FR-191 ~ FR-194, FR-197 ~ FR-201)

- 경로: 셸이 뜬 뒤 `NoticeBell`(트레이)과 `NoticeBubble`(트레이 위).
- 입력: `ShellData.notices`, localStorage `notices-read:<locale>`, 방문자 기기의 오늘 날짜.
- 처리: `unreadNotices(refs, readIds, today)`가 발행일이 오늘부터 30일 안이고 `readIds`에 없는 것을 발행일 내림차순으로 돌려준다 (FR-201). 결과가 한 개 이상이면 종에 점을 그리고, 말풍선에 첫 항목의 제목을 그린다 (FR-143, FR-197). 공지사항 창이 열리면 `markAllRead(storage, locale, refs)`가 `ShellData.notices`의 id 전부를 `notices-read:<locale>`에 쓴다 (FR-200). `notices.json`을 받기 전에, 창을 여는 그 순간에 쓴다. 받기에 실패해도 읽은 것으로 남는다. 지금 목록에 없는 id는 이때 버려서 값이 커지지 않게 한다. key를 언어마다 따로 두는 이유는, 하나로 두면 한 언어에만 있는 공지의 id가 다른 언어에서 창을 열 때 버려져 언어를 오갈 때마다 다시 안 읽은 공지가 되기 때문이다.
- 응답: 종 버튼(`aria-label` "공지사항", 안 읽은 것이 있으면 "공지사항, 새 공지 있음"), 점, 말풍선.
- 오류: localStorage를 못 쓰는 브라우저에서는 읽은 것이 저장되지 않아 방문마다 점이 다시 뜬다. 던지지 않는다.
- 서버 HTML에는 점과 말풍선이 없다. 읽은 표시와 오늘 날짜가 브라우저에만 있기 때문이다. 뜬 뒤 한 번 계산한다.
- 여는 자리는 넷이고 전부 창 관리자의 `open('notices')`를 부른다: 작업 표시줄 "공지사항" 버튼(FR-191), 시작 메뉴 항목(FR-193), 종 버튼(FR-194), 말풍선(FR-198). 바탕화면 메뉴의 항목(FR-245)도 같다. 작업 표시줄 버튼은 주 메뉴 버튼 6개 뒤에 놓고 같은 CSS 규칙으로 폭 640px 이하에서 숨긴다 (FR-192). FR-8이 세는 주 메뉴 버튼은 그대로 6개다.

말풍선의 상태.

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| 계산 전 (서버 HTML, 뜬 직후) | 안 읽은 공지 1개 이상 | 보임 |
| 계산 전 | 안 읽은 공지 0개 | 없음 |
| 보임 | 말풍선 클릭 (FR-198) | 없음. 공지사항 창이 열리고 전부 읽은 것이 된다 |
| 보임 | 닫기 버튼 (FR-199) | 닫음. 종의 점은 남는다 |
| 보임, 닫음 | 공지사항 창이 열림 (FR-200) | 없음. 점도 사라진다 |
| 닫음 | 문서를 다시 불러옴 | 계산 전 |

"닫음"은 `NoticeBell`의 메모리 상태이고 저장하지 않는다.

#### 4.10.5 부팅 화면 (FR-144, FR-207 ~ FR-211)

- 경로: 모든 주소의 첫 화면.
- 입력: sessionStorage `boot-seen`, `prefers-reduced-motion`.
- 처리: `BootScreen`의 마크업은 `layout.tsx`가 서버 HTML에 넣고, CSS가 기본으로 숨긴다(`display: none`). `<head>`의 inline script `bootInitScript()`가 그리기 전에 돌아, `boot-seen`이 없고 모션 줄이기가 아니면 `<html data-boot>`를 붙이고 `boot-seen`을 쓴다 (FR-144, FR-208, FR-210). CSS는 `[data-boot]`일 때만 부팅 화면을 보이게 한다. 같은 script가 `setTimeout` 1500 ms와 문서의 `pointerdown` 한 번을 걸어, 먼저 온 쪽이 `data-boot`를 뗀다 (FR-207, FR-209).
- 응답: 검은 바탕, 반전한 로고, `kibotos.dev`(DotGothic16), 흐르는 블록 진행 막대. `position: fixed`로 viewport를 덮고 `aria-hidden`이다.
- 오류: sessionStorage를 못 읽으면 부팅 화면을 보여주지 않는다. 방문마다 다시 뜨는 것보다 안 뜨는 쪽이 낫다.
- JavaScript가 꺼져 있으면 inline script가 돌지 않아 `data-boot`가 붙지 않는다 (FR-211, NFR-19).
- React 상태를 쓰지 않는다. hydration 전에 뜨고 닫혀야 하기 때문이다. 화면 모드 초기화(`themeInitScript`)와 같은 자리, 같은 방식이다.
- 부팅 화면은 본문을 지우지 않고 덮기만 한다. 서버 HTML과 접근성 트리의 본문은 그대로다 (FR-119).

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| 숨김 (서버 HTML) | inline script: `boot-seen` 없음, 모션 줄이기 아님 | 보임 |
| 숨김 | 그 밖 | 숨김 |
| 보임 | 1500 ms 지남 | 숨김 |
| 보임 | 아무 곳이나 누름 | 숨김 |

#### 4.10.6 우클릭 메뉴 (FR-145, FR-146, FR-212 ~ FR-220, FR-242 ~ FR-246)

- 경로: 바탕화면 영역의 `contextmenu` 이벤트.
- 입력: 이벤트의 좌표와 대상.
- 처리: `Desktop`이 이벤트를 받는다. 대상이 아이콘이면 그 아이콘을 선택하고 아이콘 메뉴를, 빈 곳이면 바탕화면 메뉴를 연다. 두 경우에만 `preventDefault`를 부른다. 창, 상단바, 작업 표시줄은 `Desktop`의 자식이 아니라서 브라우저 기본 메뉴가 뜬다 (FR-220, 4.2.1의 `Desktop` 범위). 빈 곳 우클릭은 아이콘 선택을 바꾸지 않는다. 메뉴 상태는 `Desktop`의 지역 상태 하나(`{ kind, iconId, x, y } | null`)다. 메뉴는 한 번에 하나만 열린다.
- 응답: `ContextMenu`가 `MenuList`로 항목을 그린다. `MenuList`는 `DropdownMenu`에서 목록 그리기만 떼어 낸 컴포넌트이고, Languages와 화면 모드 메뉴도 이것을 쓴다. 자리는 `menuPosition(point, size, viewport)`이 정한다. 오른쪽이나 아래로 넘치면 넘친 만큼 왼쪽과 위로 당긴다 (FR-216). 하위 메뉴(▸)는 오른쪽에 열고, 자리가 없으면 왼쪽에 연다.
- 오류: 해당 없음.
- 닫히는 때: 항목을 골랐을 때, 메뉴 바깥의 `pointerdown`, 다른 곳의 `contextmenu`(그 자리에 새로 열린다), 창 크기 변경 (FR-215).

바탕화면 메뉴의 항목은 전부 이미 있는 동작으로 이어진다 (FR-212, FR-242 ~ FR-246).

| 항목 | 부르는 것 |
| --- | --- |
| 새로 고침 (FR-212) | `location.reload()` |
| 아이콘 정렬 ▸ 이름순, 기본 순서 | `Desktop`의 `iconOrder` 상태. 그리는 순서는 `sortIcons(icons, order, locale)` (FR-213). 저장하지 않는다 |
| 바탕화면 보기 (FR-242) | 창 관리자의 `minimizeAll` (FR-13과 같다) |
| 화면 모드 ▸ (FR-243) | `useTheme().setTheme` (FR-108과 같다) |
| Languages ▸ (FR-244) | `otherLocalePath`로 이동 (FR-103과 같다) |
| 공지사항 (FR-245) | `open('notices')` |
| RSS 구독 (FR-246) | `open('rss')` |
| kibotos.dev 정보 | `open('info', { subject: 'site' })` (FR-214) |

아이콘 메뉴 (FR-146, FR-217 ~ FR-219).

| 항목 | 부르는 것 |
| --- | --- |
| 열기 (굵게) | 더블클릭과 같은 `open` (FR-6) |
| 링크 복사 | `navigator.clipboard.writeText(absoluteUrl(iconPath(icon, locale)))`. `absoluteUrl`은 `SITE_URL`을 앞에 붙이므로 값이 `https://kibotos.dev/...`다. `iconPath`는 그 아이콘이 여는 창의 주소이고, 주소가 없는 최신 글 창은 `/<locale>/`다 (FR-218) |
| 속성 | `open('info', { subject: 'icon', iconId })` (FR-219) |

정보와 속성 대화상자는 창 종류 `info` 하나다. 오류 대화상자와 같은 대화상자 틀을 쓰고, 주소를 바꾸지 않으며(`path: null`), 크기가 고정이다. 정보 대화상자는 로고(다크 모드에서 CSS `invert(1)`), 사이트 이름, 한 줄 소개(`src/i18n/{kr,en}.ts`의 `dict.info.description`. 2026-12-01 변경, PR #80·#105. 이전에는 `src/data/site.ts`의 설명 문구라고 적었다), 레포 링크, 글꼴 라이선스 표기(Galmuri11과 DotGothic16, OFL), "확인" 버튼을 보여준다. 속성 대화상자는 아이콘 그림(프로필은 `/logo.png` 32×39), 아이콘 이름, 종류(창이나 폴더), 주소, 폴더면 `ShellData.tree`의 글 수, "확인" 버튼을 보여준다.

#### 4.10.7 NEW! 표시 (FR-147, FR-221)

- 경로: 최신 글 창과 글 목록 창의 `PostTable`.
- 입력: `PostMeta.date`, 방문자 기기의 오늘 날짜.
- 처리: `isNew(date, today)`는 두 문자열이 같은지만 본다. `today`는 트레이 시계와 같은 곳(`useNow`)에서 오는 `YYYY-MM-DD`다 (DR-10). 날짜가 바뀌면 트레이를 다시 그리는 분 단위 timer가 표시도 같이 바꾼다.
- 응답: 제목 뒤, "AI 생성" 칩 앞에 `NewBadge`를 그린다. 색이 도는 것과 위아래로 뛰는 것은 CSS `@keyframes` 둘이고 `prefers-reduced-motion: reduce`에서 `animation: none`이다 (NFR-31).
- 오류: 해당 없음.
- 서버 HTML에는 표시가 없다. 트레이 시계와 같은 이유로, 빌드한 날이 화면에 박히면 안 되기 때문이다. 뜬 뒤 한 번 계산한다.

#### 4.10.8 공유 카드 이미지 (FR-148, FR-224 ~ FR-226, FR-247, NFR-34, NFR-35)

- 경로: 빌드의 `generate` 단계에서 `scripts/generate-og.ts`.
- 입력: 발행 글 전부의 언어, slug, 제목, 카테고리 표시 이름. cache 폴더 `OG_CACHE_DIR` (10절).
- 처리:

| 순서 | 하는 일 |
| --- | --- |
| 1 | 글마다 `ogFileName(post, renderKey)`로 파일 이름 `<slug>-<hash>.png`를 정한다. hash는 틀 버전, 언어, 카테고리 이름, 제목, 글꼴 파일의 hash, `satori`와 `@resvg/resvg-js`의 버전을 이은 문자열의 SHA-256 앞 8자다. 글꼴이나 두 패키지를 올리면 hash가 바뀌어 옛 카드를 다시 쓰지 않는다 |
| 2 | cache 폴더에 그 이름이 있으면 `public/og/<locale>/`로 복사한다 (NFR-35) |
| 3 | 없으면 카드를 그린다. `satori`가 JSX 틀을 SVG로, `@resvg/resvg-js`가 SVG를 1200×630 PNG로 바꾼다. 만든 파일이 300 KB를 넘으면 파일 이름과 크기를 찍고 실패한다 (NFR-34). 넘지 않으면 cache 폴더와 `public/og/<locale>/`에 쓴다 |
| 4 | 새로 만든 장수와 복사한 장수를 한 줄로 찍는다 |

- 응답: `/og/<locale>/<slug>-<hash>.png`. `pageMetadata('post', …)`가 `og:image`를 `absoluteUrl('/og/<locale>/' + ogFileName(post, renderKey))`로 주고 `twitter:card`를 `summary_large_image`로 준다 (FR-148, FR-226). 글이 아닌 화면은 사이트 공용 그림 그대로다 (FR-134).
- 오류: 그리기에 실패하면 빌드 실패다.
- 틀은 시안의 공유 카드다: 단색 하늘, 창 하나(제목 막대에 `<slug>.mdx`, 본문에 카테고리 이름과 글 제목), 아래 작업 표시줄(로고와 `kibotos.dev`). 제목은 `wrapTitle(title, measure, maxWidth, 3)`이 폭을 재서 세 줄까지 나누고, 넘치면 셋째 줄 끝을 `…`로 바꾼다 (FR-247). 카테고리 이름과 제목은 그 글의 언어 값을 넣는다 (FR-224).
- 제목이나 카테고리 이름이 바뀌면 hash가 바뀌어 주소가 바뀐다 (FR-225). 그림은 브라우저에 1년 cache되므로(4.9.3) 같은 주소로 내용을 바꿀 수 없다. 틀을 고치면 틀 버전 상수를 올려 전부 다시 만든다.
- `satori`에 주는 글꼴은 npm `galmuri` 패키지의 TTF 파일이다. `satori`는 woff2를 읽지 못한다. Galmuri11에 없는 글자(일부 한자, 이모지)가 제목에 있으면 빈 네모로 그려진다 (12.2).
- 같은 입력이면 같은 바이트가 나오게 빌드 시각과 난수를 쓰지 않는다 (FR-162와 같은 규칙).

#### 4.10.9 광고 단위 (FR-149, FR-190, FR-228 ~ FR-231, FR-259, FR-269, DR-14)

- 경로: 글 창.
- 입력: 광고 설정 값 `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT_END` (10절), 동의 상태(`accepted`일 때만 그린다).
- 처리:
  - 본문 끝: `PostView`가 본문 뒤, 이전·다음 글 앞에 `AdSlot`을 그린다 (FR-149).
  - 본문 안에는 광고를 넣지 않는다. 광고는 본문 끝 한 곳뿐이고 글 창이 아닌 화면에는 `AdSlot`을 그리는 곳이 없다 (FR-269. 2026-11-29 같은 날 변경. 이전에는 rehype 플러그인 `rehypeAdSlot`이 둘째 h2 앞에 광고 자리를 넣었다. 개발자가 광고를 글 끝 하나로 정해 뺐다)
  - `AdSlot`은 client component다. `NEXT_PUBLIC_ADSENSE_CLIENT`나 그 자리의 단위 ID가 없으면 `null`을 그린다 (FR-229). 동의 상태가 `accepted`가 아니어도 `null`을 그린다 (FR-259, 4.10.12. 2026-11-29 추가. 같은 날 한 번 "`accepted`가 아니면 비맞춤 광고를 요청한다"로 바꿨다가 되돌렸다. 12.1). 있으면 "광고" 표시와 정사각형 `ins.adsbygoogle`(게시자 ID, 단위 ID)을 그린다. 정사각형은 폭을 따라 바뀐다: 상자의 폭은 본문 단 폭과 정해 둔 최대 폭 중 작은 쪽이고 CSS `aspect-ratio: 1`로 높이를 폭과 같게 하며 `overflow: hidden`이다. `ins`는 그 상자를 채운다(`display: block; width: 100%; height: 100%`). `data-ad-format`과 `data-full-width-responsive`는 주지 않는다. 주면 Google이 크기를 고르고 폰에서 화면 폭 전체로 늘어나 정사각형과 본문 단 폭(DR-14)이 깨진다. 속성 없이 상자 크기를 따르는지는 승인 뒤 시험 광고로 확인한다 (12.2). 광고 크기는 `push`할 때의 상자 크기로 정해지고 창 크기를 바꿔도 다시 요청하지 않는다. 상자가 작아지면 넘치는 부분이 잘린다. 고정 크기는 쓰지 않는다 (SRS 7.1. 2026-11-29 같은 날 변경. 이전에는 미결이었다). 최대 폭 값은 구현 때 정한다. script는 `ads.ts`의 모듈 상태 하나(`idle`, `loading`, `loaded`, `failed`)로 다룬다. 처음 뜬 `AdSlot`이 `script` 요소를 붙여 `loading`으로 만들고, 뒤에 뜬 것은 그 상태를 같이 본다. `adsbygoogle.push({})`는 그 자리가 화면에 보일 때(`IntersectionObserver`, 폭이 0보다 클 때) 한 번만 부른다. 최소화된 창(`display: none`) 안의 자리는 폭이 0이라 거기서 부르면 AdSense가 오류를 낸다. 다른 창에 가려진 자리는 폭이 0이 아니고 `IntersectionObserver`는 가려진 것을 알지 못한다. 그래서 가려진 창에서는 광고가 요청될 수 있다 (12.2의 배치 정책 항목).
- 응답: 창 틀, 제목 막대, 버튼 모양 없이 본문 단 폭의 상자 하나다. 위에 "광고"(EN "Advertisement") 표시가 있다 (FR-228, DR-14).
- 오류: script를 못 받으면(광고 차단 포함) 모듈 상태가 `failed`가 되고, 떠 있는 `AdSlot`과 그 뒤에 뜨는 `AdSlot`이 전부 자신을 접는다. `error` 이벤트는 한 번만 오므로 이벤트가 아니라 상태를 본다.
- script는 `AdSlot`이 처음 뜰 때 붙으므로 글 창이 없는 화면에서는 AdSense로 나가는 요청이 없다 (FR-230). `layout.tsx`에 script를 두지 않는다.
- 광고가 채워지지 않으면 AdSense가 `ins`에 `data-ad-status="unfilled"`를 붙인다. CSS가 그 `ins`와 그것을 담은 상자를 `display: none`으로 접는다(`.ad:has(ins[data-ad-status="unfilled"])`) (FR-231).
- 자동 광고를 켜는 값(`enable_page_level_ads`, `data-overlays`, `data-ad-frequency-hint`)을 코드에 넣지 않는다 (FR-190). 계정 쪽 자동 광고 설정은 SIP가 확인한다.
- 광고 단위는 글 하나의 본문 끝에 붙는 부품이다. 글 창이 둘이면 창마다 그 글의 광고 단위가 하나씩 있고, 화면 전체의 수를 따로 묶지 않는다 (SRS 7.1). script는 문서에 하나다.
- 광고가 끌 수 있고 최소화되고 다른 창에 가려질 수 있는 창 안에 있다. AdSense 광고 배치 정책이 이것을 가려진 광고로 보는지는 확인하지 못했다 (12.2).
- CSP에는 광고 설정 값이 있는 빌드에서만 AdSense 출처가 들어간다 (9.1).
- (2026-12-01 추가, PR #105) 사이트 소유권 인증을 위해 `public/ads.txt`와 `layout.tsx` `<head>`의 `<meta name="google-adsense-account" ... />`를 둔다(광고 단위 `AdSlot`과 script 로드 여부와는 별개다).

#### 4.10.10 시퀀스

공지 확인 (UC-11).

```mermaid
sequenceDiagram
  participant V as 방문자
  participant S as 셸 (NoticeBell)
  participant L as localStorage
  participant W as 창 관리자
  participant N as NoticesWindow
  participant E as Cloudflare
  S->>L: notices-read:<locale> 읽기
  S->>S: unreadNotices(ShellData.notices, 읽은 id, 오늘)
  S-->>V: 종의 점, 말풍선(가장 늦은 공지 제목)
  V->>S: 종이나 말풍선을 누름
  S->>W: open('notices')
  W->>N: 창을 그림, 주소를 /<locale>/notices/로
  N->>L: markAllRead (ShellData.notices의 id 전부)
  N->>E: GET /data/<locale>/notices.json
  E-->>N: 공지 목록과 본문
  N-->>V: 목록
  S-->>V: 점과 말풍선이 사라짐
```

#### 4.10.11 개인정보처리방침 창 (FR-249 ~ FR-254, FR-268, DR-17)

2026-11-29 추가. 개인정보 동의 카드는 4.10.12에 있다.

- 경로: `/<locale>/privacy/`. 시작 메뉴의 "개인정보처리방침" 항목.
- 입력: `src/data/privacy/collected.ts`(수집하는 데이터 목록), `src/data/privacy/policy.ts`(언어별 방침 문안과 `PRIVACY_UPDATED`. 2026-12-01 변경, PR #80. 이전에는 `src/data/privacy/kr.mdx`, `en.mdx`라고 적었다).
- 처리: client 창 종류 `privacy`다. 주소로 직접 들어오면 `src/app/[locale]/privacy/page.tsx`가 빌드 때 전문을 서버 HTML로 그린다 (FR-249, 4.1.3의 방식). 문안의 수집 항목 표는 문안에 손으로 쓰지 않고 `collected.ts`를 읽어 그린다. 그래서 방침의 표와 목록이 어긋날 수 없다 (FR-251). 목록이 실제 수집과 맞는지는 아래 검사와 리뷰가 본다 (DR-17). `collected.ts`의 항목은 `{ tool, data, where, purpose, consent, origins }`이고 SRS 6.4의 표와 같은 줄을 갖는다. `origins`는 그 도구가 쓰는 CSP 출처다.
- 응답: 제목, 마지막으로 고친 날짜(`policy.ts`의 `PRIVACY_UPDATED`. FR-254. 2026-12-01 변경. 이전에는 문안 frontmatter의 `updated`였다), 열 항목(FR-250), 광고 문단과 `https://www.google.com/settings/ads` 링크(FR-252), 댓글이 giscus와 GitHub를 거치고 로그인하면 로그인 세션이 남는다는 문단(FR-268).
- 오류: 해당 없음.
- 시작 메뉴의 항목들은 서버 HTML에 `a` 요소로 들어 있다(메뉴는 닫힌 채로 숨겨져 있을 뿐이다). 그래서 모든 화면의 서버 HTML에 방침 주소로 가는 링크가 있다 (FR-253).
- 이 주소는 사이트맵에 넣지 않는다. `noindex`는 걸지 않는다. 방침은 누구나 찾을 수 있어야 한다.
- 방침 문안과 목록을 콘텐츠 폴더가 아니라 레포에 둔다. 방침은 코드가 부르는 외부 도구와 같이 바뀌어야 하고, 도구를 더하는 PR이 목록을 같이 고쳤는지 리뷰에서 볼 수 있다.
- CI의 검사 하나(`scripts/check-collected.ts`)가 CSP의 외부 출처(9.1)마다 `collected.ts`에 그 도구의 줄이 있는지 본다. 외부 출처를 더하고 목록을 안 고치면 실패한다 (DR-17). 이 검사가 못 잡는 것이 둘 있다: 이미 열려 있는 wildcard 출처(`*.google.com`) 아래로 들어오는 새 도구, CSP 출처 없이 이 사이트 코드가 직접 저장소에 쓰는 것. 둘은 리뷰가 본다.

#### 4.10.12 개인정보 동의 카드 (FR-255 ~ FR-262, FR-270, DR-12, NFR-30)

2026-11-29 추가.

- 경로: 모든 화면. 셸이 뜬 뒤.
- 입력: localStorage `consent`.
- 처리: 동의 상태는 셋이다: `unset`(선택 전), `accepted`, `rejected`. `ConsentProvider`(`src/shell/ConsentProvider.tsx`)가 뜬 뒤 `readConsent(storage, today)`로 읽어 context로 내려 준다. 저장된 선택이 거부이고 그 날짜가 `today`보다 1년 넘게 앞서면 `readConsent`는 `unset`을 돌려준다. 그래서 카드가 다시 뜬다 (FR-270. 2026-11-29 같은 날 추가). 수락은 기한이 없다. `ConsentCard`는 상태가 `unset`일 때만 그린다 (FR-255). "수락"과 "거부"는 `writeConsent(storage, choice, today)`로 `{ choice, date }`를 쓰고 상태를 바꾼다 (FR-257, FR-258). 카드는 창 관리자의 창이 아니라 셸의 고정 요소라서 창을 열고 닫거나 주소가 바뀌어도 그대로 있고, 닫는 버튼이 없다 (FR-256). 방침 창의 "동의 다시 선택" 버튼은 `clearConsent(storage)`를 불러 상태를 `unset`으로 되돌린다 (FR-261).
- 응답: 작업 표시줄 바로 위, 화면 오른쪽 아래에 붙는 작은 상자다(폰 폭에서는 폭 전체). 한두 문장, 방침 링크, "수락"과 "거부" 버튼. `position: fixed`이고 화면을 덮는 배경을 깔지 않는다 (FR-262).
- 오류: localStorage를 못 쓰는 브라우저에서는 선택이 저장되지 않아 상태가 늘 `unset`이다. 카드가 방문마다 뜨고 광고와 GA4는 없다.
- 서버 HTML에는 카드가 없다. 선택이 브라우저에만 있기 때문이다. 종의 점, NEW! 표시와 같은 규칙이다. JavaScript가 꺼져 있으면 카드도 없고 광고와 분석 script도 돌지 않는다.
- 유럽 경제 지역, 영국, 스위스를 코드에서 가리지 않는다. 규칙은 어디서나 같다: 수락한 방문자에게만 광고를 요청한다. 그 지역의 요청에는 인증된 CMP 신호가 없어 Google이 맞춤 광고를 내지 않을 것으로 본다. CMP가 없는 요청이 실제로 어떻게 되는지는 Google 문서에 없어 승인 뒤 리허설에서 본다 (SRS 7.1). 이 사이트의 동의 카드는 그 신호(TCF)를 내지 않는다.
- 동의를 보는 곳은 둘이다. `AdSlot`(4.10.9)은 `adConfig`가 있고 상태가 `accepted`일 때만 그린다. 아니면 `null`이라 script도 붙지 않는다 (FR-259). 쿠키를 쓰는 방문 분석(GA4) script를 넣는 `Ga4`도 `accepted`일 때만 넣는다 (FR-260, 4.10.13). 쿠키를 쓰지 않는 Cloudflare Web Analytics(4.8.8)는 동의를 보지 않는다.
- `accepted`에서 `unset`이나 `rejected`로 바뀌면 이미 불린 AdSense script와 그것이 쓴 쿠키는 그 문서에 남아 있다. `clearConsent(storage)`는 저장 값만 지우고 문서를 다시 불러온다. 쿠키는 다시 불러온 문서에서 지운다: 셸이 뜰 때 상태가 `accepted`가 아니면 `removeAnalyticsCookies`가 `_ga`와 `_ga_`로 시작하는 쿠키를 지운다. gtag는 쿠키를 `Domain=kibotos.dev`로 쓰므로 host에만 걸린 것과 등록 도메인에 걸린 것 둘 다, `path=/`로 지운다. 다시 불러오기 전에 지우면 떠나는 문서의 gtag가 쿠키를 다시 쓸 수 있어서 이 순서로 한다 (2026-11-29 리뷰 뒤 변경. 이전에는 `clearConsent`가 지웠다). 이 사이트 도메인에 쓰인 광고 쿠키도 같은 방식으로 지울 수 있지만 이름을 아직 모르고, Google 도메인에 쓰인 쿠키는 이 사이트가 지울 수 없다 (12.2).
- 부팅 화면(4.10.5)이 떠 있는 동안에는 부팅 화면이 카드 위를 덮는다. 부팅 화면이 닫히면 카드가 보인다.
- (2026-11-29 리뷰 뒤 추가) 세션 중간에 수락하면 문서를 다시 불러오지 않는다. 이미 열려 있는 글 창의 `AdSlot`이 그 자리에서 그려져 광고를 요청하고, `Ga4`가 script를 붙여 `config`가 지금 주소의 화면 조회 한 건을 보낸다. 수락하기 전의 조회는 Cloudflare Web Analytics에만 있다.
- (2026-11-29 리뷰 뒤 추가) 탭이 여럿이면 `ConsentProvider`가 `storage` 이벤트(`key === 'consent'`)로 다른 탭의 선택을 받아 상태를 맞춘다. 상태가 `accepted`에서 벗어나면 그 탭도 문서를 다시 불러온다. 한 탭에서 거부했는데 다른 탭이 GA4와 광고를 계속 돌리는 일을 막는다.
- (2026-11-29 리뷰 뒤 추가) 폰 폭에서는 카드가 폭 전체를 쓰므로, 카드가 떠 있는 동안 창 영역의 아래쪽 여백을 카드 높이만큼 준다. 글 창의 이전·다음 글과 댓글이 카드에 가려지지 않는다 (FR-262). 알림 말풍선(SCR-01-12)이 같이 뜨면 말풍선을 카드 위쪽에 쌓는다. 겹치지 않는다.

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| `unset` (카드 보임, 광고와 GA4 없음) | "수락" | `accepted` |
| `unset` | "거부" | `rejected` |
| `unset` | 화면 이동, 다시 불러오기, 다시 방문 | `unset` |
| `accepted` (카드 없음, 광고와 GA4 있음) | 방침 창의 "동의 다시 선택" | `unset` (문서를 다시 불러온다) |
| `rejected` (카드 없음, 광고와 GA4 없음) | 방침 창의 "동의 다시 선택" | `unset` |
| `rejected` | 거부한 날부터 1년이 지난 뒤의 방문 (FR-270) | `unset` |

#### 4.10.13 GA4 방문 분석 (FR-260, FR-263 ~ FR-267, FR-271)

2026-11-29 추가. 같은 날 다시 썼다. 이전에는 화면 조회를 창 관리자가 직접 보내고 주소에서 검색어를 뗐으며 자동 측정을 스크롤만 켰다. 개발자가 자동 측정을 전부 켜기로 해 GA4에 맡기는 쪽으로 바꿨다.

- 경로: 모든 화면. 동의 상태가 `accepted`가 된 뒤.
- 입력: `NEXT_PUBLIC_GA_MEASUREMENT_ID` (10절), 동의 상태.
- 처리: `Ga4`(`src/shell/Ga4.tsx`)는 client component다. 측정 ID가 없거나 동의 상태가 `accepted`가 아니면 아무것도 하지 않는다 (FR-260, FR-265). 둘 다 맞으면 `https://www.googletagmanager.com/gtag/js?id=<측정 ID>` script를 한 번 붙이고 `gtag('js', new Date())`와 `gtag('config', <측정 ID>)`를 한 번씩 부른다 (FR-263). 사이트가 `gtag`를 부르는 것은 이 둘과 아래 글 창 스크롤 이벤트뿐이다. `user_id`와 사용자 속성을 넘기지 않는다 (FR-266).
- 응답: 화면에 보이는 것이 없다.
- 오류: script를 못 받으면(차단 포함) 아무 일도 일어나지 않는다. 던지지 않는다.
- 화면 조회는 GA4의 자동 측정이 센다. 첫 화면은 `config`가, 그 뒤는 "browser history 변화로 세기"가 맡는다. 창 관리자가 주소를 바꿀 때마다 한 번 세어진다 (FR-264). 여는 것(`pushState`)뿐 아니라 닫을 때의 `history.back()`이나 `replaceState`, 플레이그라운드 언어 전환의 `replaceState`에도 반응하는 것으로 알고 있다. 실제 속성에서 확인한다 (12.2). 창 관리자는 `document.title`을 먼저 바꾸고 주소를 바꾼다. 순서가 반대면 화면 조회에 이전 창의 제목이 실린다. 주소를 바꾸지 않는 창(최신 글, 카테고리, 대화상자)은 세어지지 않는다. 방문 분석 beacon(4.8.8)과 같은 규칙이다.
- 자동 측정은 전부 켠다: 화면 조회, 스크롤, 바깥 링크 클릭, 사이트 검색, 동영상, 파일 받기, 양식 (FR-267). 검색 결과 창의 주소가 `/<locale>/search/?q=<검색어>`라서 GA4가 `q`를 검색어로 읽는다. Google signals는 다음 버전으로 미뤘고 Google Ads 연결은 켜지 않는다 (SRS 7.1). 자료 보유 기간은 14개월로 둔다 (SRS 7.1). 이것은 코드가 아니라 계정 설정이라 SIP가 적용 절차를, STP 인수 체크리스트가 확인을 맡는다.
- 동의 상태를 Google의 consent mode로 넘기지 않는다. 수락하지 않으면 script 자체가 없으므로 넘길 것이 없다.
- 서버 HTML에는 GA4 script가 없다. 동의가 브라우저에만 있기 때문이다.
- CSP에는 측정 ID가 있는 빌드에서만 GA4 출처가 들어간다 (9.1).
- Cloudflare Web Analytics(4.8.8)는 그대로 같이 돈다. 동의와 무관하고 쿠키를 쓰지 않는다.
- (2026-11-29 추가, FR-271) GA4의 자동 스크롤 측정은 문서 전체가 90%까지 내려갔을 때만 센다. 글은 창 안의 스크롤 영역에서 내려가므로 들어오지 않는다. 그래서 글 창이 직접 보낸다. `useScrollDepth`(`src/features/post/scrollDepth.ts`)가 글 창의 스크롤 영역에서 `reachedDepth(scrollTop, clientHeight, scrollHeight, 0.9)`가 처음 참이 될 때 `gtag('event', 'scroll', { percent_scrolled: 90, page_location: <그 글의 주소> })`를 한 번 부른다. 동의 상태가 `accepted`이고 측정 ID가 있을 때만이다. 본문이 창보다 짧아 스크롤이 없는 글은 열리자마자 한 번 보낸다. 이름과 값은 GA4의 자동 스크롤 이벤트와 같게 맞춰 보고서에서 같은 자리에 모인다. 동영상 측정은 이 UI에 YouTube embed가 없어 모이는 것이 없고, 따로 메우지 않는다.
