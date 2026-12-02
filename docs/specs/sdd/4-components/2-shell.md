### 4.2 셸 (FR-1 ~ FR-20, FR-150, FR-102 ~ FR-111, FR-176 ~ FR-177, FR-184 ~ FR-185, FR-188, FR-288 ~ FR-291)

| 항목 | 내용 |
| --- | --- |
| 책임 | 모든 화면에 깔리는 바탕화면을 그린다: 상단바, 바탕화면 아이콘, 작업 표시줄, 시작 메뉴, 트레이, 커서. 바탕 장면은 따로 둔 부품을 불러 깐다. 언어 전환, 읽기 설정(글꼴, 글자 크기), 화면 모드를 맡는다 (2026-12-02 변경. 읽기 설정을 더했다). 창들이 처음부터 쓰는 데이터를 한 번 받아 내려 준다 |
| 제공 인터페이스 | `src/app/[locale]/layout.tsx`가 그리는 화면, context `useShellData()`. FR-1 ~ FR-20, FR-150, FR-102 ~ FR-111, FR-288 ~ FR-291. 사용사례: UC-1, UC-5, UC-6 |
| 의존 | 창 관리자(창 열기, 작업 표시줄이 창 상태를 읽음), 바탕 장면, 콘텐츠 파이프라인(카테고리 트리, 글 수, 최신 글 50개, 용어 글자별 개수) |
| 구현 모듈 | `src/app/[locale]/layout.tsx`, `src/shell/TopBar.tsx`, `Desktop.tsx`, `DesktopIcon.tsx`, `Taskbar.tsx`, `StartMenu.tsx`, `Tray.tsx`, `DropdownMenu.tsx`, `SettingsMenu.tsx`, `reading.ts`, `useReading.ts`, `theme.ts`, `src/i18n/`, `src/styles/cursors.css` |

#### 4.2.1 구성

`layout.tsx`는 server component다. 빌드 때 언어마다 한 번 돌아 아래 데이터를 만들고 `ShellProvider`(client)에 넘긴다. 이 데이터는 모든 페이지의 HTML에 들어가고, 창을 열 때는 다시 받지 않는다.

(2026-11-30 추가) 셸 데이터는 build 산출물에서 읽는다 (요청 때 콘텐츠 폴더를 읽지 않는다). `npm run generate`가 콘텐츠 폴더에서 `buildShellData`(`src/shell/data.ts`)로 값을 만들어 `public/data/<locale>/shell.json`에 쓰고, `layout.tsx`는 `getShellData`(`src/shell/builtData.ts`)로 그 파일만 읽는다. 이유: `layout.tsx`는 셸 안 404(4.1.6)에서 요청 때도 그려지는데 image에는 콘텐츠 폴더가 없다 (FR-272). `builtData.ts`는 콘텐츠 읽기 모듈(`src/content/posts.ts` 등)을 import하지 않고, 단위 테스트가 요청 때 도는 모듈에서 그 import가 없는지 본다. 근거는 12.1 (Claude Opus 5.5 결정, 개발자 위임, 2026-11-30)

```ts
type ShellData = {
  locale: 'kr' | 'en';
  tree: CategoryNode[];          // 상위 4개와 그 아래 카테고리, 이름, 발행 글 수 (FR-3, FR-17, FR-42)
  latest: PostMeta[];            // 발행일 내림차순 첫 50개 (FR-36, FR-37)
  totalPosts: number;
  glossaryCounts: Record<string, number>;   // 글자별 용어 수 (FR-74, FR-75)
  feeds: FeedRef[];              // 전체 피드와 카테고리별 피드 주소 (FR-92)
  notices: NoticeRef[];          // 최신 공지 20개의 id, 제목, 발행일 (FR-143, FR-197. 2026-11-29 추가)
};
```

화면 구조는 다음과 같다.

```tsx
<html lang data-theme data-reading-font data-reading-size>  // 화면 모드 (FR-108), 글꼴과 글자 크기 (FR-289, FR-290)
  <body>
    <BootScreen />                // 부팅 화면. 기본은 숨김이고 <head>의 inline script가 보이게 한다 (4.10.5, 2026-11-29 추가)
    <Backdrop />                  // 바탕 장면: 낮·밤 그림과 Canvas. aria-hidden (NFR-15). 바탕 장면 부품
    <ShellProvider data>
      <WindowManager windowSlot={window}>
        <TopBar />                // 로고, 검색칸, 설정, 화면 모드 (FR-1, FR-288)
        <Desktop />               // 아이콘 8개 (FR-2)
        {children}                // 직접 들어온 페이지의 창
        <Taskbar />               // 메뉴 버튼, 주 메뉴 버튼, 창 버튼, 트레이 (FR-8)
        <ConsentCard />           // 개인정보 동의 카드. 선택 전에만 보인다 (4.10.12, 2026-11-29 추가)
        <Ga4 />                   // 동의한 방문자의 GA4 방문 분석. 보이는 것이 없다 (4.10.13, 2026-11-29 추가)
      </WindowManager>
    </ShellProvider>
  </body>
</html>
```

(2026-11-29 추가) 위 그림에는 없지만 `layout.tsx`에서는 `SceneProvider`가 `Backdrop`과 `ShellProvider`를 함께 감싸고 (4.11.6), `ConsentProvider`가 `ShellProvider` 바로 안에서 `WindowManager`를 감싼다 (4.10.12). `ConsentCard`, `Ga4`, 글 창의 `AdSlot`이 그 상태를 읽는다. `Desktop` 요소는 아이콘 열만이 아니라 상단바와 작업 표시줄 사이 영역 전체를 덮는다. client 창과 `@window` 슬롯의 창은 `Desktop`의 형제로 그 위에 그려지고 `Desktop`의 자식이 아니다. 그래서 창이 없는 자리의 클릭과 우클릭은 `Desktop`이 받고, 창 안의 것은 받지 않는다 (FR-5, FR-145, FR-189, FR-220).

화면 문자열은 `src/i18n/kr.ts`, `en.ts` 두 사전에 있고 키가 같다. 영어 사전에 한글이 없는지 단위 테스트가 본다 (FR-105). 방문자에게 보이는 문자열에 '노트북'이 없는지도 같은 테스트가 본다 (DR-9).

(2026-11-29 추가) 컴포넌트는 화면 문자열을 사전에서만 꺼낸다. 사전 파일 밖의 컴포넌트 소스에 한글 문자열 리터럴이 있는지 스크립트(`scripts/check-strings.ts`)가 보고 CI에서 돈다 (NFR-32). 제외는 파일 하나씩, 이유와 같이 적는다. 옛 주소 표와 프로필 내용(`src/data/profile.ts`, 4.6.3)이 제외다 (Claude 결정, 2026-11-30). 개수 표기는 사전의 함수 항목이 맡는다. `count.posts(n)`은 한국어 사전에서 `글 <n>편`, 영어 사전에서 `1 post`나 `<n> posts`를 돌려주고, `count.terms(n)`도 같은 식이다 (FR-188). 복수형 규칙은 `Intl.PluralRules`로 고른다.

#### 4.2.2 바탕화면 아이콘 (FR-2 ~ FR-7)

- 경로: 바탕화면 아이콘 클릭, 더블클릭, 탭.
- 입력: 아이콘 id, pointer 종류.
- 처리: 선택은 `Desktop`의 지역 상태 하나(`selectedId`)다. 클릭하면 그 id로 바꾸고, 빈 곳을 클릭하면 `null`로 바꾼다 (FR-4, FR-5). 더블클릭은 `open`을 보낸다 (FR-6). 폰 폭(`phone: true`)에서는 한 번 탭이 `open`이다 (FR-7).
- 응답: 아이콘 8개가 2열로 놓인다. 순서는 최신 글, 용어사전, 플레이그라운드, 프로필, 상위 카테고리 4개(트리 순서)다. 상위 카테고리 아이콘은 이름과 `tree`의 글 수를 보여준다 (FR-3).
- 오류: 해당 없음.
- 아이콘은 `button` 요소다 (NFR-14). 선택 규칙은 폴더 창 안 항목과 같은 hook(`useSelection`)을 쓴다 (FR-52, FR-53).

#### 4.2.3 작업 표시줄과 트레이 (FR-8 ~ FR-15, FR-20)

- 경로: 작업 표시줄 버튼 클릭.
- 입력: 창 관리자 상태.
- 처리: 주 메뉴 버튼 6개(홈, 글 목록, 카테고리, 용어사전, 플레이그라운드, 프로필)는 언제나 그리고, 그 뒤에 주 메뉴에 없는 열린 창(`post`, `folder`, `rss`, `search`, `latest`, `info`, `privacy`)의 버튼을 연 순서로 그린다 (FR-8, FR-9). (2026-11-29 변경. `info`와 `privacy`를 더했다. `notices` 창은 따로 생기는 버튼이 없고 "공지사항" 버튼(FR-191)이 주 메뉴 버튼처럼 그 창의 버튼 노릇을 한다) 버튼을 누르면 `taskbarClick`을 보낸다. "홈"은 `minimizeAll`이다 (FR-13).
- 응답: 활성 창의 버튼은 눌린 모양이다. 폭 640px 이하에서는 주 메뉴 버튼 6개를 CSS로 숨긴다 (FR-20).
- (2026-11-29 추가) 폭이 줄어도 상단바와 작업 표시줄은 한 줄이다. 둘 다 `flex-wrap: nowrap`이고, 작업 표시줄 버튼은 기본 폭 140px에서 44px까지(`flex: 0 1 140px; min-width: 44px`), 상단바 검색칸은 60px까지 줄어든다. 검색칸이 먼저 줄도록 `flex-shrink`를 버튼보다 크게 준다 (FR-176). 버튼 글자는 말줄임하고 `title`에 전체 이름을 넣는다 (FR-177).
- 오류: 해당 없음.
- 트레이의 날짜와 시각은 브라우저에서만 그린다. 서버 HTML에는 빈 자리(`suppressHydrationWarning`)만 있고, 뜬 뒤 `Date`로 `YYYY-MM-DD`와 `HH:MM`을 채운다. 다음 분이 시작될 때 timer로 다시 그린다 (FR-14, FR-15, DR-10). 빌드 시각이 화면에 박히지 않는다.
- (2026-11-29 추가) 주 메뉴 버튼 6개 뒤에 "공지사항" 버튼을 하나 더 그리고(FR-191, FR-192), 트레이의 날짜 왼쪽에 종 버튼을, 트레이 위에 알림 말풍선을 그린다(FR-143, FR-194, FR-197). 시작 메뉴에는 RSS 구독 뒤에 "공지사항" 항목이 붙는다(FR-193). 동작은 부가 화면 부품(4.10.4)에 있다. 바탕화면 영역의 우클릭 메뉴는 4.10.6에 있다.

#### 4.2.4 시작 메뉴 (FR-16 ~ FR-19, FR-150)

- 경로: 작업 표시줄 "메뉴" 버튼.
- 입력: `tree`.
- 처리: 메뉴 항목은 홈, 글 목록, 카테고리 ▸, 용어사전, 플레이그라운드, 프로필, RSS 구독, 공지사항, 개인정보처리방침이다 (FR-150, FR-193, FR-253. 2026-11-29 변경. 공지사항과 개인정보처리방침을 더했다). 항목은 `a` 요소이고 메뉴가 닫혀 있을 때도 서버 HTML에 들어 있다. 카테고리는 상위 4개 ▸ 그 아래 카테고리로 펼쳐진다. 펼침은 hover와 클릭 둘 다 받는다(폰에는 hover가 없다) (FR-17). 항목을 고르면 `open`을 보내고 메뉴를 닫는다. 카테고리 항목은 그 카테고리의 폴더 창을 연다 (FR-18).
- 응답: 메뉴 바깥의 `pointerdown`에서 닫힌다 (FR-19).
- 오류: 해당 없음.

#### 4.2.5 언어 전환 (FR-102 ~ FR-106)

- 경로: 상단바 설정 버튼 ▸ 언어 묶음 ▸ Korean, English. 바탕화면 우클릭 메뉴의 Languages ▸도 같은 주소를 쓴다 (FR-244). (2026-12-02 변경. 이전에는 상단바 Languages 버튼이었다)
- 입력: 지금 주소, 지금 주소의 주인인 창.
- 처리: 다른 언어의 주소를 만든다. 주소의 첫 조각(`kr`, `en`)만 바꾼다. 지금 주소가 글 주소이고 그 창의 `meta.hasTranslation`이 false면 `/<다른 언어>/`로 간다 (FR-104). `meta`는 `RouteWindow`가 창을 등록할 때 같이 넘긴 값이다. 직접 들어온 글은 페이지가 같은 값을 넘긴다. 최신 글 50개 밖의 글도 이 값으로 정해진다 (2026-11-29 변경. 이전에는 값을 얻는 곳을 적지 않았다). 이동은 일반 링크(`<a href>`)다. 언어가 바뀌면 셸 데이터가 전부 바뀌므로 문서를 새로 받는다.
- 응답: 지금 언어 옆에 ✓가 붙는다 (FR-102). 영어 글 창의 번역본 띠와 원문 링크는 글 찾기와 읽기 부품이 그린다 (FR-106).
- 오류: 해당 없음.

설정 메뉴와 화면 모드는 같은 `DropdownMenu` 컴포넌트를 쓴다. (2026-12-02 변경. 이전에는 Languages와 화면 모드였다)

#### 4.2.6 화면 모드 (FR-107 ~ FR-111)

- 경로: 상단바 화면 모드 버튼 ▸ Light, Dark, System.
- 입력: localStorage `theme` (`light`, `dark`, `system`. 없으면 `system`), `prefers-color-scheme`.
- 처리: 고른 값을 localStorage에 넣고 `<html data-theme>`을 `light`나 `dark`로 바꾼다. `system`이면 `matchMedia('(prefers-color-scheme: dark)')`를 따르고 그 변화를 듣는다 (FR-108, FR-110).
- 응답: 버튼은 고른 모드의 아이콘과 이름을 보여준다 (FR-107). giscus에는 `postMessage`로 테마를 알린다 (FR-111).
- 오류: localStorage를 못 쓰면(차단) `system`으로 동작하고 저장하지 않는다.
- 첫 화면이 번쩍이지 않게 `<head>`의 inline script가 첫 그리기 전에 localStorage를 읽어 `data-theme`을 붙인다 (FR-109). 이 script는 빌드 때 고정된 한 덩어리이고 CSP의 `script-src`가 허용한다 (9절).

#### 4.2.7 커서 (FR-184, FR-185, FR-113)

(2026-11-29 추가)

- 경로: 모든 화면.
- 입력: `public/cursors/`의 SVG 세 개.
- 처리: 전역 CSS 한 파일(`src/styles/cursors.css`)이 정한다. `html`은 화살표 커서, `a`와 `button`과 `[role="button"]`은 손가락 커서(hotspot 11 0), `<html data-busy>`일 때는 모래시계 커서(hotspot 16 16)다. (2026-11-30 변경. 이전 값 8 8은 16칸 viewBox 기준이었고, hotspot은 그려지는 32px 기준이라 가운데가 16 16이다) 입력칸은 브라우저의 `text` 커서를 그대로 쓴다. 각 규칙은 뒤에 표준 커서 이름(`default`, `pointer`, `progress`)을 붙여 파일을 못 받았을 때도 동작한다.
- 응답: 커서 그림.
- 오류: 해당 없음.

#### 4.2.8 읽기 설정 (FR-288 ~ FR-291, NFR-46) (2026-12-02 추가)

- 경로: 상단바 설정 버튼 ▸ 언어, 글꼴, 글자 크기.
- 입력: localStorage `reading-font`(`noto-sans-kr`, `ibm-plex-sans-kr`, `nanum-gothic`, `nanum-myeongjo`, `galmuri11`. 없거나 목록 밖이면 `noto-sans-kr`), localStorage `reading-size`(`14`, `16`, `18`, `20`. 없거나 목록 밖이면 `16`).
- 처리: `SettingsMenu`가 `DropdownMenu` 안에 세 묶음(`role="group"`)을 그린다. 언어 묶음은 4.2.5의 링크다. 글꼴과 글자 크기 항목은 `menuitemradio` 버튼이고, 누르면 `useReading`이 값을 localStorage에 넣고 `<html>`의 `data-reading-font`, `data-reading-size`를 바꾼다. 메뉴는 닫지 않는다 (FR-288). 값과 CSS 사이는 `tokens.css`의 custom property 두 개다. `[data-reading-font=…]`가 `--reading-font`(글꼴 이름 목록)를, `[data-reading-size=…]`가 `--reading-size`를 덮어쓴다. 글 창(`.post`)만 이 두 값을 읽는다 (FR-289, FR-290).
- 응답: 지금 값 앞에 ✓가 붙는다. 글 창 글자가 바로 바뀐다.
- 오류: localStorage를 못 쓰면(차단) 그 페이지에서만 값을 들고 있고 저장하지 않는다. 화면 모드(4.2.6)와 같다.
- 첫 화면이 기본값으로 그려졌다 바뀌지 않게 `<head>`의 inline script(`readingInitScript`)가 첫 그리기 전에 두 값을 읽어 `<html>`에 붙인다 (FR-291). 화면 모드 script처럼 빌드 때 고정된 한 덩어리다.
- 글꼴 파일: Galmuri11은 `public/fonts/`의 파일이고 나머지 넷은 `@fontsource` 패키지(devDependencies)의 CSS를 `layout.tsx`가 import한다. Next.js가 빌드 때 그 woff2·woff 파일을 `/_next/static/media/`로 복사하므로 사이트 밖으로 나가는 글꼴 요청이 없다 (NFR-10). 패키지는 400·700 굵기 두 개만 import한다. 각 `@font-face`가 한국어 글자 범위를 나눈 `unicode-range` 조각이라 브라우저는 화면에 쓰인 글꼴의, 쓰인 글자의 조각만 받는다 (NFR-46).
