## 4. 화면 테스트

화면 하나나 부품 하나가 요구사항대로 보이고 반응하는지 본다. 두 가지 방식으로 나눈다.

- 4.1 컴포넌트 테스트: Vitest의 jsdom 환경에서 React Testing Library로 컴포넌트를 그린다. 데이터는 테스트 안에서 만든 값이고 `fetch`는 가짜다. jsdom에는 배치, CSS 계산, Canvas, `IntersectionObserver`가 없으므로 그런 것이 필요 없는 조작과 표시만 본다. 스크롤 끝 감지는 가짜 `IntersectionObserver`로 일으킨다.
- 4.2 브라우저 테스트: Playwright가 fixture 빌드를 띄운 `next start`를 연다 (띄우는 방법은 5절). 배치, CSS, Canvas 픽셀, 요청 건수, 브라우저 저장소, 클립보드를 본다. CI에서는 chromium, firefox, webkit 세 엔진에서 돈다 (SDD 7).

같은 요구사항이 2절(함수)과 여기(화면)에 둘 다 나오면, 2절은 계산이 맞는지를, 여기는 그 결과가 화면에 붙었는지를 본다.

### 4.1 컴포넌트 테스트

#### 셸과 창 틀

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-2 Desktop shows the eight icons by name` | FR-2 | 아이콘이 8개이고 이름이 목록과 같다 |
| `FR-4 clicking an icon selects only that icon` | FR-4 | 클릭한 아이콘만 선택 상태이고, 다른 아이콘을 클릭하면 선택이 옮겨 간다 |
| `FR-5 clicking the empty desktop clears the selection` | FR-5 | 선택 상태인 아이콘이 0개다 |
| `FR-6 double-clicking an icon opens its window in front` | FR-6 | 해당 창이 열려 맨 앞에 있다 |
| `FR-8 Taskbar shows the menu button, six main buttons and the tray` | FR-8 | 메뉴 버튼, 주 메뉴 버튼 6개, 트레이가 있다 |
| `FR-9 opening a post window adds a taskbar button with the post title` | FR-9 | 버튼이 1개 늘고 제목이 글 제목이다 |
| `FR-10, FR-11, FR-12 a taskbar button opens, minimizes or raises its window` | FR-10, FR-11, FR-12 | 닫힌 창은 열려 맨 앞에 오고, 맨 앞 창은 숨고 버튼이 남으며, 가려진 창은 맨 앞에 온다 |
| `FR-13 the home button minimizes every window` | FR-13 | 보이는 창이 0개이고 창 버튼은 남는다 |
| `FR-14 Tray shows the device date` | FR-14 | 가짜 시계를 2026-12-31로 두면 `2026-12-31`이 보인다 |
| `FR-15 Tray shows the device time and updates each minute` | FR-15 | 가짜 시계 09:05에 `09:05`가 보이고 1분 뒤 `09:06`으로 바뀐다 |
| `FR-16 the menu button opens the start menu` | FR-16 | 클릭 뒤 시작 메뉴가 보인다 |
| `FR-150 StartMenu holds the main menu items and RSS` | FR-150 | 항목이 홈, 글 목록, 카테고리, 용어사전, 플레이그라운드, 프로필, RSS 구독, 공지사항, 개인정보처리방침이다 |
| `FR-17 StartMenu cascades categories from the category tree` | FR-17 | 상위 4개가 보이고, 하나에 올리면 그 하위 목록이 카테고리 트리와 같다 |
| `FR-18 choosing a start menu item opens the window and closes the menu` | FR-18 | `dev/git`을 고르면 그 폴더 창이 열리고 메뉴가 사라진다 |
| `FR-19 clicking outside closes the start menu` | FR-19 | 메뉴가 보이지 않는다 |
| `FR-177 every taskbar button carries its full name as title` | FR-177 | 버튼마다 `title` 속성이 전체 이름이다 |
| `FR-21 WindowFrame has a title and three buttons` | FR-21 | 열린 창마다 제목과 최소화, 최대화, 닫기 버튼이 있다 |
| `FR-23 the minimize button hides the window and keeps its taskbar button` | FR-23 | 창이 보이지 않고 버튼이 남아 있다 |
| `FR-26 double-clicking the title bar toggles maximize` | FR-26 | 더블클릭마다 최대화 상태가 뒤집힌다 |
| `FR-27 closing a post window removes the window and its taskbar button` | FR-27 | 창과 그 버튼이 없다 |
| `FR-28 clicking a window makes only that window active` | FR-28 | 클릭한 창만 활성 상태다 |
| `FR-102, FR-103 the settings language group lists Korean and English, marks the current one and links the same screen` | FR-102, FR-103 | KR 화면에서 Korean에 ✓가 있고 English 링크가 같은 화면의 EN 주소다 (2026-12-02 변경. 이전 이름은 `FR-102 LanguageMenu lists Korean and English with a check on the current one`) |
| `FR-288 the settings menu has language, font and size groups and stays open after a font pick` | FR-288 | 세 묶음 이름이 있고 글꼴 항목을 누른 뒤에도 메뉴가 있다 (2026-12-02 추가) |
| `FR-289 choosing a font stores it and sets data-reading-font` | FR-289 | 나눔명조를 고르면 localStorage `reading-font`와 `<html data-reading-font>`가 `nanum-myeongjo`이고 그 항목에 ✓가 있다 (2026-12-02 추가) |
| `FR-290 choosing a size stores it and sets data-reading-size` | FR-290 | 크게를 고르면 localStorage `reading-size`와 `<html data-reading-size>`가 `18`이다 (2026-12-02 추가) |
| `FR-107 the theme button shows the current mode name` | FR-107 | 모드를 바꾸면 버튼 글자가 그 모드 이름이다 |

#### 글 찾기

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-36 LatestWindow shows title, category, level and date columns newest first` | FR-36 | 행이 날짜 내림차순이고 열 네 개가 있다 |
| `FR-37 LatestWindow starts with 50 rows` | FR-37 | 글 120개에서 처음 행이 50개다 |
| `FR-38 LatestWindow appends the next 50 at the end of the table` | FR-38 | 끝에 닿으면 행이 100개가 된다 |
| `FR-153 LatestWindow shows a loading row while the next rows are pending` | FR-153 | 응답을 늦춘 상태에서 로딩 행이 보인다 |
| `FR-41 clicking a latest-posts row opens that post window` | FR-41 | 그 글 제목의 창이 열려 있다 |
| `FR-42 PostsWindow shows the category tree with counts and the table` | FR-42 | 트리의 상위 4개와 글 수가 준 값과 같다 |
| `FR-43 the category tree starts collapsed` | FR-43 | 첫 화면에 하위 카테고리가 보이지 않는다 |
| `FR-44 choosing a category narrows the table` | FR-44 | `dev/git`을 고르면 표의 글이 전부 `dev/git`이다 |
| `FR-45 the level filter narrows the table` | FR-45 | Lv2를 고르면 표의 글이 전부 `level: 2`다 |
| `DR-7 the level column shows Lv1 to Lv3 and a dash otherwise` | FR-45 | `level` 1, 2, 3인 글은 Lv1, Lv2, Lv3으로, 학습 글과 `level`이 없는 글은 "—"로 보인다 |
| `FR-46 chapter order is available only with one category chosen` | FR-46 | 정렬을 바꾸면 행 순서가 그 기준과 같고, 카테고리를 안 고른 상태에서는 장 순서를 고를 수 없다 |
| `FR-47 clicking a posts-list row opens that post window` | FR-47 | 그 글 제목의 창이 열려 있다 |
| `FR-173 only AI posts show the AI chip next to the title` | FR-173 | `aiGenerated`가 참인 행에만 표시가 있다 |
| `FR-187 the AI chip explains itself in its title` | FR-187 | `title`이 KR "이 글은 AI가 작성하고 사람이 검토했어요", EN "Written by AI, reviewed by a person"이다 |
| `FR-147 a row shows NEW! only on the post's date` | FR-147 | 가짜 시계가 글의 `date`와 같은 날이면 표시가 있고 다음 날이면 없다 |
| `FR-48 CategoriesWindow shows the four parent folders` | FR-48 | 폴더가 4개이고 이름이 카테고리 트리와 같다 |
| `FR-49 a parent folder lists its categories with counts in tree order` | FR-49 | `dev`의 폴더 목록과 순서가 카테고리 트리와 같다 |
| `FR-50 a category folder lists its posts in chapter order` | FR-50 | `dev/git`의 글이 장 순서다 |
| `FR-51 the folder window shows the current path` | FR-51 | 상위 이름과 카테고리 이름으로 된 경로가 보인다 |
| `FR-52 clicking a folder item selects only that item` | FR-52 | 창 안에 선택 항목이 하나다 |
| `FR-53 clicking the empty area of a folder window clears the selection` | FR-53 | 선택 항목이 0개다 |
| `FR-54 double-clicking a folder enters it` | FR-54 | 경로가 그 폴더로 바뀐다 |
| `FR-154 the up button goes one folder up` | FR-154 | `dev/git`에서 누르면 `dev` 폴더 내용이 보인다 |
| `FR-155 double-clicking a post in a folder opens its window` | FR-155 | 글 창이 열려 있다 |
| `FR-156 a truncated title carries the full title as title` | FR-156 | 긴 제목 항목의 `title` 속성이 전체 제목이다 |

#### 용어사전, 검색, 도구 창

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-69 TermPopover shows name, description, categories and the dictionary link` | FR-69 | 팝업의 용어 이름, 현재 언어 설명, 카테고리가 준 값과 같고 "사전에서 보기"가 있다 |
| `FR-70 the dictionary link opens the glossary window at the term` | FR-70 | 용어사전 창에 그 용어가 보인다 |
| `FR-74 GlossaryWindow shows a section and a count per letter` | FR-74 | 섹션별 수가 준 개수와 같다 |
| `FR-77 clicking an open section collapses it` | FR-77 | 그 섹션의 용어가 보이지 않는다 |
| `FR-78 a term entry shows the description of the current locale` | FR-78 | KR 화면은 `ko`, EN 화면은 `en` 값을 보여준다 |
| `FR-79 the glossary finds terms by name without case` | FR-79 | `tailscale`로 찾으면 `Tailscale`이 나온다 |
| `FR-84 SearchWindow shows post and term tabs with counts` | FR-84 | 탭 이름 옆 건수가 결과 수와 같다 |
| `FR-85 a post hit shows title, address, match count and a highlighted excerpt` | FR-85 | 발췌 안 검색어가 강조 요소로 감싸여 있다 |
| `FR-86 the term tab lists terms whose name contains the query` | FR-86 | `tail`로 찾으면 용어 탭에 `Tailscale`이 있다 |
| `FR-89 a long result list is drawn in parts` | FR-89 | 결과 60건에서 처음 행 수가 60보다 적고 끝에 닿으면 늘어난다 |
| `FR-90 zero results show guidance and two buttons` | FR-90 | 안내 문구와 용어사전에서 찾기, 글 목록 보기 버튼이 보인다 |
| `FR-91 a spelling suggestion searches again when clicked` | FR-91 | `kubernetse`에 `kubernetes`가 제안되고, 누르면 결과가 나온다 |
| `FR-92 RssWindow lists the full feeds of both locales and the tag feeds of the current one` | FR-92 | 목록의 주소가 준 피드 주소와 같다. 그 주소가 200인지는 3절(FR-126, FR-127)이 본다 |
| `FR-94 RssWindow previews the recent items of the chosen feed` | FR-94 | 미리보기의 글이 가짜 피드의 최근 항목과 같다 |
| `FR-95 ProfileWindow shows only the content of the chosen tab` | FR-95 | 탭 네 개가 있고 누른 탭의 내용만 보인다 |
| `FR-96 the contact tab links GitHub, LinkedIn, email, RSS and the portfolio` | FR-96 | 링크 다섯 개가 있고 주소가 설정값과 같다 |
| `FR-96 the tab row shows the portfolio link before any tab is clicked` | FR-96 | 첫 화면의 탭 줄에 포트폴리오 링크가 보이고 주소가 설정값과 같다 |
| `FR-97 PlaygroundWindow offers six languages and swaps the example code` | FR-97 | 언어 목록이 6개이고, 언어를 바꾸면 편집기 예시 코드가 그 언어 것이다 |
| `FR-99 reset restores the example code` | FR-99 | 코드를 고친 뒤 초기화하면 예시 코드와 같다 |
| `FR-161 the Compiler Explorer notice shows for C and not for Python` | FR-161 | C를 고르면 안내 문구가 보이고 Python을 고르면 보이지 않는다 |

#### 공지와 대화상자

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-142 NoticesWindow lists type chip, title and date per notice` | FR-142 | 공지 3개가 발행일 내림차순이고 줄마다 종류 칩, 제목, `YYYY-MM-DD` 날짜가 있다 |
| `FR-195 clicking a notice expands and collapses its body` | FR-195 | 클릭 뒤 본문 문장이 보이고 다시 클릭하면 보이지 않는다 |
| `FR-202 NoticesWindow says there is no notice for an empty list` | FR-202 | "공지가 없어요"가 보인다 |
| `FR-191 the taskbar shows a notices button that opens the notices window` | FR-191 | "공지사항" 버튼이 있고 클릭 뒤 공지사항 창이 맨 앞이다 |
| `FR-193 the start menu's notices item opens the notices window` | FR-193 | 고르면 공지사항 창이 열리고 메뉴가 사라진다 |
| `FR-143 NoticeBell shows no dot when there is no notice` | FR-143 | 공지가 0개면 종 버튼에 점 요소가 없다 |
| `FR-194 the tray bell opens the notices window` | FR-194 | `aria-label`이 있는 종 버튼이 있고 클릭 뒤 공지사항 창이 열려 있다 |
| `FR-255 ConsentCard shows the purpose text, the policy link, accept and reject` | FR-255 | 네 요소가 있고 방침 링크의 `href`가 `/<locale>/privacy/`다 |
| `FR-256 ConsentCard has no button other than accept and reject` | FR-256 | 카드 안 `button`이 "수락"과 "거부" 둘뿐이다 |
| `FR-257, FR-258 ConsentCard is rendered only while consent is unset` | FR-257, FR-258 | 상태가 `unset`이면 보이고, "수락"이나 "거부"를 누르면 사라지며, `accepted`나 `rejected`로 시작하면 처음부터 없다 |
| `FR-259 AdSlot renders nothing unless consent is accepted` | FR-259 | 광고 설정 값이 있어도 `unset`과 `rejected`에서는 아무것도 그리지 않고 script 요소를 붙이지 않는다. `accepted`에서는 그린다 |
| `FR-260, FR-263, FR-265 Ga4 adds the gtag script only with a measurement ID and accepted consent` | FR-260, FR-263, FR-265 | 측정 ID가 있고 동의가 `accepted`일 때만 gtag script 요소가 하나 붙고 `gtag('js', …)`와 `gtag('config', <측정 ID>)`가 한 번씩 불린다. 다시 그려져도 늘지 않는다. `unset`, `rejected`, 측정 ID 없음에서는 script도 호출도 없다 |
| `FR-270 ConsentCard shows again for a rejected choice older than one year` | FR-270 | 가짜 시계 기준 366일 전의 거부가 저장돼 있으면 카드가 보이고, 364일 전이면 보이지 않는다. 366일 전의 수락이면 보이지 않는다 |
| `FR-214 the info dialog shows logo, name, tagline, repo link and font licence` | FR-214 | 다섯 요소가 있고 레포 링크의 `href`가 사이트 설정의 레포 주소다 |
| `FR-219 the properties dialog shows name, kind, address and the post count of a folder` | FR-219 | `dev` 폴더 아이콘의 대화상자에 이름, "폴더", 주소, 준 글 수가 있다 |

### 4.2 브라우저 테스트

#### 셸, 폭, 바탕 장면

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-1, FR-2, FR-8 the home screen draws the top bar, 8 desktop icons and the taskbar` | FR-1 | 홈과 글 주소 두 곳의 상단바에 로고, 검색칸, 설정 버튼, 화면 모드 버튼이 있다 (2026-12-02 변경. 이전 이름은 `FR-1 the top bar shows logo, search box, Languages and theme button`이고 설정 대신 Languages였다) |
| `FR-3 folder icons show the fixture's post counts` | FR-3 | fixture에서 센 글 수와 아이콘의 수가 같다 |
| `FR-7 one tap opens an icon's window at width 390` | FR-7 | 폭 390에서 탭 한 번 뒤 창이 열려 있다 |
| `FR-20 the main menu buttons are hidden at width 390` | FR-20 | 주 메뉴 버튼 6개가 보이지 않고 메뉴 버튼은 보인다 |
| `FR-192 the notices button is hidden at width 390` | FR-192 | "공지사항" 버튼이 보이지 않는다 |
| `FR-176 top bar and taskbar stay one line at four widths` | FR-176 | 폭 1920, 1024, 700, 390에서 두 막대의 높이가 한 줄 높이와 같다 |
| `FR-178 the backdrop is the day picture in Light and the night picture in Dark` | FR-178 | Light에서 바탕 그림이 낮 그림이고 Dark로 바꾸면 밤 그림이다 |
| `FR-179 sun and moon are drawn in the top-right quarter` | FR-179 | 1920×1080과 390×844에서 해·달이 그려진 Canvas 영역이 보이는 바탕 영역 오른쪽 위 4분의 1 안이다 |
| `FR-180, FR-183 glow and barn light pixels change between two clock instants` | FR-180, FR-183 | clock으로 멈춘 두 시점의 빛 번짐 픽셀과 밤 헛간 불빛 픽셀이 다르고, 원판 픽셀은 같으며, 낮 장면에는 불빛 픽셀이 없다 |
| `FR-181, FR-182 stars and shooting stars are drawn on the night canvas` | FR-181, FR-182 | 두 시점에 밝기가 바뀐 별 픽셀이 있고, clock을 60초 돌리는 동안 별똥별 픽셀이 나온다. 횟수와 간격은 2절이 센다 |
| `FR-184 the default cursor is the pixel arrow` | FR-184 | 바탕화면 위 문서의 cursor 값이 픽셀 화살표 커서 파일이다 |
| `FR-185 links and buttons use the pixel hand cursor` | FR-185 | `a`와 `button` 요소의 cursor 값이 픽셀 손가락 커서 파일이다 |
| `NFR-15 the backdrop is hidden from the accessibility tree` | NFR-15 | 접근성 트리에 장식 요소가 0개다 |
| `NFR-31 light effects and animations stop under reduced motion` | NFR-31 | `reducedMotion: 'reduce'`에서 2초 간격 Canvas 픽셀이 같고 실행 중인 `document.getAnimations()`가 0개다 |
| `FR-178 the backdrop picture is scaled as pixels in each engine` | FR-178 | 세 엔진에서 바탕 그림의 `image-rendering` 계산값이 pixelated 계열이다 (SDD 7, 4.11.1) |

#### 창과 주소

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-22 dragging the title bar moves the window` | FR-22 | (100, 50)만큼 끌면 창 위치가 같은 만큼 바뀐다 |
| `FR-24 maximize fills the area between top bar and taskbar` | FR-24 | 창 크기가 바탕화면 영역과 같다 |
| `FR-25 maximize again restores position and size` | FR-25 | 최대화 전 위치·크기와 같다 |
| `FR-292 a maximized post window covers the top bar and taskbar at desktop width` | FR-292 | 폭 1280에서 글 주소로 들어오면 상단바와 작업 표시줄이 숨고 글 창의 상자가 viewport(0, 0, 1280, 800)와 같다. 복원하면 두 막대가 보이고, 다시 최대화한 뒤 최소화해도 두 막대가 보인다 (2026-12-07 추가) |
| `FR-292 the bars stay at phone width` | FR-292 | 폭 390에서 글 주소로 들어오면 상단바와 작업 표시줄이 보인다 (2026-12-07 추가) |
| `FR-29 home opens with three windows` | FR-29 | 홈 첫 화면에 창이 3개이고 이름이 목록과 같다 |
| `FR-30 home opens with no window at width 390` | FR-30 | 보이는 창이 0개다 |
| `FR-31 windows open maximized at width 390` | FR-31 | 연 창의 크기가 바탕화면 영역과 같다 |
| `FR-32 opening a window does not reload the document` | FR-32 | 창을 연 뒤에도 같은 document이고 셸 상태가 유지된다 |
| `FR-33 opening a post window sets the address to the post address` | FR-33 | `location.pathname`이 글 주소다 |
| `FR-34 back closes the window opened last and restores the address` | FR-34 | 홈에서 글을 열고 뒤로 가면 주소가 홈이고 글 창이 없다 |
| `FR-35 a post address opens with one maximized post window` | FR-35 | 글 주소 첫 화면에 글 창 하나가 최대화로 보인다 |
| `FR-151 opening the glossary window changes the address with no document request` | FR-151 | 주소가 바뀌고 그동안 문서 요청이 0건이다 |
| `FR-152 the glossary window address opens the glossary window in a new tab` | FR-152 | 새 탭에서 용어사전 창이 보인다 |
| `FR-151, FR-253 the start menu's privacy item opens the policy window without a document request` | FR-151, FR-253 | 시작 메뉴에서 "개인정보처리방침"을 고르면 방침 창이 열리고 주소가 `/<locale>/privacy/`로 바뀌며, 그동안 문서 요청이 0건이다 |
| `FR-249 the privacy address opens with the policy window` | FR-249 | `/kr/privacy/`로 직접 들어오면 방침 창이 보이고, JavaScript를 끈 브라우저에서도 방침의 마지막 항목이 보인다 |
| `FR-203 the notices window has an address like the other client windows` | FR-203 | 열 때 문서 요청이 0건이고 주소가 바뀌며, 그 주소를 새 탭에서 열면 200이고 공지사항 창이 보인다 |
| `FR-101 /about/ opens with the profile window` | FR-101 | 프로필 창이 보인다 |
| `FR-158 /playground/ opens with the playground window` | FR-158 | 플레이그라운드 창이 보인다 |
| `FR-159 /playground/<lang>/ opens the playground in that language` | FR-159 | 언어 6개의 주소에서 고른 언어가 주소의 언어다 |
| `FR-160 /glossary/ opens with the glossary window` | FR-160 | 용어사전 창이 보인다 |

#### 글, 용어사전, 검색, 도구

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-39 the table header stays visible after scrolling` | FR-39 | 스크롤 뒤에도 머리 행이 보인다 |
| `FR-40 category and date columns are hidden at width 390` | FR-40 | 두 열이 보이지 않는다 |
| `FR-55 one tap opens a folder item at width 390` | FR-55 | 탭 한 번에 열린다 |
| `FR-56 a long title takes one line in a folder window` | FR-56 | 긴 제목 항목의 높이가 한 줄이다 |
| `FR-59, FR-60 a table of contents item scrolls to its heading` | FR-59, FR-60 | 목차 순서가 본문 헤딩과 같고, 클릭 뒤 그 헤딩이 창 안에 보인다 |
| `FR-61 the table of contents highlights the current section` | FR-61 | 둘째 섹션까지 내리면 둘째 항목만 강조된다 |
| `FR-62, FR-64 code and math are drawn with highlighting and KaTeX` | FR-62, FR-64 | 코드 블록에 강조 토큰이, 수식 자리에 KaTeX 마크업이 있다 |
| `FR-63 the copy button puts the code on the clipboard` | FR-63 | 기록된 클립보드 값이 코드와 같다 |
| `FR-65 a wide table wraps its cells to fit the window` | FR-65 | 폭 800에서 칸 6개짜리 fixture 표의 상자와 창 본문 모두 `scrollWidth`가 `clientWidth` 이하이고, 칸 글자가 두 줄 이상이다 (2026-12-07 변경. 이전에는 `FR-65 a wide table scrolls inside itself`, 표 상자 안에서 가로 스크롤) |
| `FR-67 SortVisualizer and SqlPlayground render inside a post` | FR-67 | 두 컴포넌트가 화면에 그려진다 |
| `FR-68 term links show a dotted underline` | FR-68 | 용어 링크의 밑줄 계산값이 점선이다 |
| `FR-71 a post shows previous and next in chapter order` | FR-71 | 카테고리 첫 글에는 이전이 없고 가운데 글의 이전·다음이 장 순서와 같다 |
| `FR-72 giscus is asked for the old repo and the post pathname` | FR-72 | 가로챈 giscus 요청의 repo가 옛 레포이고, 찾는 낱말이 글 주소에서 맨 앞 `/`를 뗀 pathname이다 |
| `FR-73 giscus is requested only when the comments come into view` | FR-73 | 글 창을 열기만 해서는 giscus 요청이 없고, 댓글 위치까지 내리면 생긴다 |
| `FR-111 giscus follows the screen mode` | FR-111 | 다크 화면에서 giscus 요청의 테마가 다크다 |
| `FR-106 an English post shows the translation banner with the Korean link` | FR-106 | 표시 띠가 있고 링크가 같은 slug의 KR 글 주소다 |
| `FR-186 the post column reaches from the table of contents to the window edge at width 1920` | FR-186 | 기본 창과 최대화한 창 모두, 본문 단 왼쪽 끝이 목차 열 오른쪽 끝과, 오른쪽 끝이 창 스크롤 영역 오른쪽 끝과 1px 이하로 같고 좌우 안쪽 여백이 같다 (2026-12-02 변경. 이전에는 `FR-186 the post column is at most 72ch and centred at width 1920`, 72ch 이하와 좌우 여백 차 1px 이하) |
| `FR-75 opening the glossary fetches no letter file` | FR-75 | 창을 여는 동안 글자별 용어 파일 요청이 0건이다 |
| `FR-76 expanding a letter fetches that letter once` | FR-76 | A를 펼치면 용어 파일 요청이 1건이고 A 용어가 보인다. 응답을 늦추면 로딩 표시가 보인다 |
| `FR-80 a term address opens the glossary at that term` | FR-80 | `/kr/glossary/#tailscale`로 들어오면 Tailscale 항목이 보인다 |
| `FR-81 terms that differ only in case show as one entry` | FR-81 | `API`와 `api`가 항목 하나다 |
| `FR-82 submitting the search box opens the result window` | FR-82 | 검색 결과 창이 열려 있고 검색어가 보인다 |
| `FR-83 search finds a word that is only in a body, in the current locale` | FR-83 | 본문에만 있는 낱말로 그 글이 나오고, EN 화면에서는 KR 글이 나오지 않는다 |
| `FR-87 clicking a post hit opens the post window` | FR-87 | 글 창이 열려 있다 |
| `FR-88 clicking a term hit opens the glossary at the term` | FR-88 | 용어사전 창에 그 용어가 보인다 |
| `FR-93 copy address puts the feed address on the clipboard` | FR-93 | 기록된 클립보드 값이 피드 주소와 같다 |
| `FR-98 each playground language runs its example` | FR-98 | 언어마다 예시 코드의 기대 출력이 결과 칸에 나온다. C와 C++은 가로챈 Compiler Explorer 응답을 쓴다 |
| `NFR-12 playground code leaves the browser only for C and C++` | NFR-12 | SQL, HTML, JavaScript, Python 실행 중 밖으로 나가는 요청이 0건이고, C와 C++ 실행 중 요청의 host가 godbolt.org뿐이다 |
| `FR-100 home loads no playground engine` | FR-100 | 홈을 여는 동안 실행 엔진 파일 요청이 0건이다 |

#### 언어, 화면 모드, 상태 화면, 분석

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-103 choosing English goes to the same post in English` | FR-103 | KR 글에서 고르면 같은 slug의 EN 글 주소다 |
| `FR-104 choosing English on an untranslated post goes to the English home` | FR-104 | 주소가 `/en/`이다 |
| `FR-105 the English shell has no Korean UI text` | FR-105 | `/en/` 화면의 창 제목, 메뉴, 아이콘 이름, 버튼 글자에 한글이 없다 |
| `FR-188 English counts use post and posts` | FR-188 | 글 1편, 11편인 카테고리 폴더가 `/en/`에서 `1 post`, `11 posts`로 보인다 |
| `FR-108 choosing Dark switches the document and the backdrop` | FR-108 | 문서에 다크 표시가 붙고 배경이 밤 장면이다 |
| `FR-109 the chosen mode is applied from the first paint of the next visit` | FR-109 | Dark를 고른 뒤 `/_next/static/**` 요청을 전부 막고 다시 열면(JavaScript 묶음이 오지 않아 hydration이 일어나지 않는다) `<html data-theme>`이 다크다. HTML 안의 초기화 script만으로 붙었다는 뜻이다 |
| `FR-110 System follows prefers-color-scheme` | FR-110 | System에서 기기 설정을 dark로 흉내 내면 다크 화면이다 |
| `FR-289 a chosen font applies to the post window and not to the top bar` | FR-289 | 설정 메뉴에서 나눔명조를 고르면 글 본문 문단의 계산된 `font-family` 첫 이름이 `Nanum Myeongjo`이고 상단바는 `Galmuri11`이다. 고르기 전에는 `Noto Sans KR`이다 (2026-12-02 추가) |
| `FR-290 a chosen size sets the post paragraph font size` | FR-290 | 고르기 전 본문 문단의 계산된 `font-size`가 `16px`이고 크게를 고르면 `18px`이다 (2026-12-02 추가) |
| `FR-291 the chosen font and size are applied from the first paint of the next visit` | FR-291 | 나눔고딕과 아주 크게를 고른 뒤 `/_next/static/**/*.js` 요청을 막고 다시 열어도 `<html>`의 두 속성이 남고 본문 문단이 `20px`이다 (2026-12-02 추가) |
| `NFR-46 a post in the default font requests no other reading font` | NFR-46 | 글을 열고 본문을 그린 뒤 네트워크 기록에 `noto-sans-kr` 글꼴 요청이 1개 이상, `ibm-plex-sans-kr`, `nanum-gothic`, `nanum-myeongjo` 요청이 0개다 (2026-12-02 추가) |
| `FR-112 a window shows the loading pane while its content is pending` | FR-112 | 응답을 늦춘 상태에서 창 안에 로딩 표시와 "서버에서 받아 오고 있어요"가 보인다 |
| `FR-113 the cursor is the hourglass while content is pending` | FR-113 | 받는 동안 문서의 cursor 값이 모래시계 커서다 |
| `FR-114 an unknown address shows the error dialog with that address` | FR-114 | 응답이 404이고 대화상자에 그 주소와 확인, 글 목록 버튼이 보인다 |
| `FR-115 the dialog's OK goes home` | FR-115 | 주소가 `/<locale>/`이다 |
| `FR-116 the dialog's posts button opens the posts window` | FR-116 | 글 목록 창이 열려 있다 |
| `FR-169 the favicon has a transparent corner` | FR-169 | favicon을 Canvas에 그려 읽은 모서리 픽셀의 alpha가 0이다 |
| `FR-175 one analytics report is sent per screen and per window address change` | FR-175 | 빌드된 HTML에 가짜 token이 든 beacon script 요소가 하나 있다. 대역 beacon이 센 값으로, 글 주소를 열면 문서 열림 1번, 홈에서 글 창을 열면 `history.pushState` 호출이 1번 더다. 이 테스트가 보는 것은 사이트가 `pushState`를 몇 번 부르는지까지다. 실제 beacon이 보고 요청을 몇 건 보내는지는 8절 13이 본다 |
| `NFR-30 analytics and ads leave no cookie and no storage value in browsers that have not accepted` | NFR-30 | 광고 설정 값과 GA4 측정 ID가 있는 광고 빌드에서 저장소가 빈 브라우저와 거부한 브라우저로 화면을 돈 뒤 `document.cookie`가 비어 있고 localStorage의 키가 SDD 6.5의 키뿐이다. 두 script가 불리지 않는 것은 FR-259와 FR-260 행이 본다. 실제 사이트에서의 값은 8절 22와 25가 본다 |

#### 공지, 부팅 화면, 우클릭 메뉴

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-143 the bell shows a dot while a notice is unread` | FR-143 | 저장소가 빈 브라우저에서 clock을 fixture 공지의 발행일로 두면 종 버튼에 점 요소가 있다 |
| `FR-197 the bubble shows the title of the latest unread notice` | FR-197 | 안 읽은 fixture 공지 중 발행일이 가장 늦은 것의 제목이 말풍선에 있다 |
| `FR-198 clicking the bubble opens the notices window` | FR-198 | 공지사항 창이 열려 있다 |
| `FR-199 closing the bubble keeps the dot and the bubble stays away` | FR-199 | 닫기 뒤 말풍선이 없고 점은 있다. 다른 창을 열고 닫아도 말풍선이 없다 |
| `FR-200 opening the notices window marks everything read across reloads` | FR-200 | 창을 연 뒤 점과 말풍선이 없고, 문서를 다시 불러와도 없다. 읽은 표시는 언어별 키(`notices-read:<locale>`)에 남는다 |
| `FR-201 a notice older than 30 days is not unread` | FR-201 | clock을 발행일 31일 뒤로 두면 점과 말풍선이 없고, 30일 뒤면 있다 |
| `FR-196 the maintenance window is shown in the device time zone` | FR-196 | 시간대 Asia/Seoul에서 `2026-12-01 02:00 ~ 04:00`, UTC에서 `2026-11-30 17:00 ~ 19:00`으로 보인다. 날짜를 넘기는 fixture 공지는 Asia/Seoul에서 `2026-12-01 23:00 ~ 2026-12-02 01:00`이다 |
| `FR-144 the boot screen covers the viewport on the first visit of a session` | FR-144 | 저장소가 빈 브라우저로 홈을 열면 부팅 화면 요소가 viewport를 덮고 있다 |
| `FR-207 clicking anywhere closes the boot screen` | FR-207 | 부팅 화면이 보이지 않고 셸이 보인다 |
| `FR-208 the boot screen is not shown again in the same session` | FR-208 | 닫힌 뒤 문서를 다시 불러오거나 다른 주소로 가도 부팅 화면이 없다 |
| `FR-209 the boot screen closes itself after 1.5 seconds` | FR-209 | clock으로 1.4초에는 보이고 1.6초에는 보이지 않는다 |
| `FR-210 the boot screen is skipped under reduced motion` | FR-210 | `reducedMotion: 'reduce'`와 빈 저장소로 홈을 열면 부팅 화면이 없다 |
| `FR-211 the boot screen never shows without JavaScript` | FR-211 | JavaScript를 끈 브라우저로 글 주소를 열면 부팅 화면 요소가 보이지 않고 본문이 보인다 |
| `FR-145 right-clicking the empty desktop opens the eight-item menu` | FR-145 | 항목 8개가 목록 순서로 보이고, 그 `contextmenu` 이벤트의 `defaultPrevented`가 `true`다 |
| `FR-212 the refresh item reloads the document` | FR-212 | 고른 뒤 문서의 navigation이 한 번 일어난다 |
| `FR-242 the show-desktop item minimizes every window` | FR-242 | 보이는 창이 0개이고 메뉴가 없다 |
| `FR-243 the screen mode submenu switches the mode` | FR-243 | Dark를 고르면 문서에 다크 표시가 붙고 메뉴가 없다 |
| `FR-244 the Languages submenu goes to the same screen in that language` | FR-244 | KR 홈에서 English를 고르면 주소가 `/en/`이다 |
| `FR-245 the notices item opens the notices window` | FR-245 | 공지사항 창이 맨 앞에 있고 메뉴가 없다 |
| `FR-246 the RSS item opens the RSS window` | FR-246 | RSS 구독 창이 맨 앞에 있고 메뉴가 없다 |
| `FR-213 sorting icons by name is not kept across a reload` | FR-213 | "이름순"을 고르면 아이콘 이름이 사전 순서이고, 문서를 다시 불러오면 FR-2의 순서다 |
| `FR-215 clicking outside closes the context menu` | FR-215 | 메뉴가 보이지 않는다 |
| `FR-216 the context menu stays inside the viewport` | FR-216 | 바탕화면 오른쪽 아래 끝에서 우클릭해도 메뉴의 네 변이 viewport 안이다 |
| `FR-146 right-clicking an icon selects it and opens the three-item menu` | FR-146 | 그 아이콘만 선택 상태이고 열기, 링크 복사, 속성이 보인다 |
| `FR-217 the icon menu's open item opens the window` | FR-217 | 해당 창이 맨 앞에 있다 |
| `FR-218 the icon menu's copy link puts the absolute address on the clipboard` | FR-218 | 용어사전 아이콘에서 고르면 기록된 값이 `https://kibotos.dev/<locale>/glossary/`다 |
| `FR-220 right-click inside a window, the top bar or the taskbar is left to the browser` | FR-220 | 글 창 본문, 상단바, 작업 표시줄에서 `contextmenu` 이벤트의 `defaultPrevented`가 `false`이고 사이트 메뉴가 없다 |

#### NEW! 표시, 달토끼

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-221 the NEW! badge is animated` | FR-221 | 표시 요소에 실행 중인 애니메이션이 1개 이상이다 |
| `FR-189 the fifth click on the moon shows the rabbit and nothing is stored` | FR-189 | Dark 화면에서 달 자리를 네 번 누르면 토끼 픽셀이 없고 다섯 번째에 생긴다. 다시 불러오면 없고 저장소에 관련 키가 0개다 |
| `FR-222 clicks outside the moon and in the day scene are not counted` | FR-222 | Light에서 해 자리를 다섯 번, Dark에서 달 바깥을 다섯 번 눌러도 토끼가 없다 |
| `FR-223 the rabbit keeps pounding, and holds still under reduced motion` | FR-223 | clock으로 멈춘 두 시점의 토끼 영역 픽셀이 다르고, 모션 줄이기에서는 같다 |

#### 광고 단위, 개인정보 동의, GA4 (광고 빌드)

가짜 광고 설정 값과 가짜 GA4 측정 ID를 준 빌드에서 돈다. "기본 빌드"라고 적은 행만 기본 빌드에서 돈다. 표의 "수락한 브라우저"는 `addInitScript`로 localStorage `consent`에 `accepted`를 넣고 시작한 것이고, "거부한 브라우저"는 `rejected`를 넣은 것이며, "선택 전"은 저장소가 빈 것이다. 동의 상태를 적지 않은 행은 기본값인 거부로 돈다 (1.2). 광고 단위는 수락한 브라우저에만 보이므로 (FR-259) 광고를 보는 행은 수락한 브라우저로 돈다.

| 테스트 | SRS | 기대 |
| --- | --- | --- |
| `FR-149 an accepted browser sees one square ad slot after the whole body` | FR-149 | 수락한 브라우저의 글 창에 광고 단위 요소가 1개이고, 본문 전체의 마지막 요소 뒤, 이전·다음 글 앞에 있다. viewport 폭 1920과 390 둘 다에서 그려진 폭과 높이가 같고 본문 단보다 넓지 않다. 정사각형의 최대 폭 값은 구현 때 정하므로 값은 보지 않는다. `ins` 요소에 `data-ad-format`과 `data-full-width-responsive` 속성이 없다 (SDD 4.10.9) |
| `FR-149 two open post windows each have exactly one ad slot` | FR-149 | 수락한 브라우저에서 글 창 두 개를 같이 열면 창마다 광고 단위 요소가 1개씩이다. 창 수에 따른 상한이 없다 |
| `FR-149 the ad is requested once, and only while its post window is shown` | FR-149 | 수락한 브라우저에서 글 창을 열자마자 최소화하면 대역 AdSense script가 센 `adsbygoogle.push` 횟수가 0이고, 창을 다시 보이면 1이 된다. 다시 최소화했다 보여도 늘지 않는다 (SDD 4.10.9) |
| `FR-259, FR-263 accepting mid-session shows the ad and loads gtag without a reload` | FR-259, FR-263 | 선택 전 브라우저로 글 창을 열어 둔 채 "수락"을 누르면, 문서를 다시 불러오지 않고 그 글 창에 광고 단위가 생기며 gtag script 요청이 1건 나간다 (SDD 4.10.12) |
| `FR-259, FR-260 rejecting in another tab makes this tab leave accepted and reload` | FR-259, FR-260 | 한 context에 수락한 페이지 둘을 열고 한쪽의 방침 창에서 다시 골라 거부하면, 다른 쪽 페이지가 `storage` 이벤트를 받아 문서를 다시 불러오고 그 뒤 AdSense 출처와 GA4 출처로 나가는 요청이 0건이다 |
| `FR-269 there is no ad slot inside the post body or on non-post screens` | FR-269 | 수락한 브라우저에서 h2가 3개인 fixture 글의 본문 요소 안에 광고 단위 요소가 0개이고, 홈과 폴더 창과 용어사전 창에 광고 단위 요소가 0개다 |
| `FR-228 the ad slot is preceded by the ad label` | FR-228 | 수락한 브라우저에서 광고 단위 바로 앞에 "광고"(EN: "Advertisement")가 있다 |
| `FR-230 the ad script is requested only on screens with a post window` | FR-230 | 수락한 브라우저에서 홈, 카테고리 폴더, 용어사전 주소를 열어 둔 동안 AdSense 출처 요청이 0건이고, 글 창을 열면 생긴다 |
| `FR-231 an unfilled ad slot collapses with its label` | FR-231 | 수락한 브라우저에서 광고 단위에 `data-ad-status="unfilled"`를 넣으면 그 단위와 표시의 높이가 0이다 |
| `FR-259 unset and rejected browsers get no ad slot and no AdSense request` | FR-259 | 선택 전 브라우저와 거부한 브라우저로 글 창을 열면 AdSense 출처로 나가는 요청이 0건이고 광고 단위 요소가 없다. 수락한 브라우저에서는 요청이 생긴다 |
| `FR-229 an accepted browser on the default build sees no ad slot` | FR-229 | 기본 빌드에서 수락한 브라우저로 글 창을 열어도 광고 단위 요소와 AdSense script가 0개다 |
| `FR-260 unset and rejected browsers send nothing to GA4` | FR-260 | 저장소가 빈 브라우저와 거부한 브라우저로 화면을 돈 뒤 `www.googletagmanager.com`과 `*.google-analytics.com`으로 나가는 요청이 0건이고 `document.cookie`가 비어 있다. 대역 beacon(FR-175)은 선택과 무관하게 불린다 |
| `FR-263 an accepted browser requests the gtag script once` | FR-263 | 수락한 브라우저로 홈을 열면 gtag script 요청이 1건이다. 창을 더 열어도 늘지 않는다 |
| `FR-265 an accepted browser on the default build sends nothing to GA4` | FR-265 | 측정 ID 없는 기본 빌드에서 수락한 브라우저로 홈을 열면 GA4 출처로 나가는 요청이 0건이다 |
| `FR-266 an accepted browser's dataLayer holds only js, config and scroll entries` | FR-266 | 수락한 브라우저에서 글 창을 열어 끝까지 내리고 검색하고 바깥 링크를 누른 뒤 `window.dataLayer`에 사이트가 넣은 항목이 `js`, 측정 ID `config`, 글 창의 `scroll` 이벤트뿐이다. 화면 조회와 자동 측정은 실제 gtag script의 일이라 여기서 보이지 않고 8절 25가 본다 |
| `FR-271 scrolling a post body to 90 percent sends one scroll event` | FR-271 | 수락한 브라우저에서 글 창 본문을 끝까지 내리면 `dataLayer`에 `scroll` 이벤트가 그 글 주소와 함께 한 번 들어가고, 다시 올렸다 내려도 늘지 않는다. 절반만 내리면 0번이다. 글 창이 둘이면 창마다 한 번이다. 본문이 창보다 짧은 글은 열자마자 한 번이다. 거부한 브라우저에서는 0번이다 |
| `FR-255 the consent card shows on a first visit` | FR-255 | 저장소가 빈 브라우저로 홈을 열면 카드가 보이고 네 요소가 있다. 방침 링크의 `href`가 `/<locale>/privacy/`다 |
| `FR-256 the consent card stays across windows and reloads until a choice is made` | FR-256 | 카드가 보이는 채로 글 창을 열고 닫고 문서를 다시 불러와도 카드가 있다 |
| `FR-257 accepting closes the card for this and later visits` | FR-257 | 수락 뒤 카드가 없고, 문서를 다시 불러와도 없다 |
| `FR-258 rejecting closes the card for this and later visits` | FR-258 | 거부 뒤 카드가 없고, 문서를 다시 불러와도 없다 |
| `FR-261 choosing again from the policy window brings the card back` | FR-261 | 수락한 브라우저에서 방침 창의 "동의 다시 선택"을 누르면 문서가 다시 불리고 카드가 보인다. 거기서 거부하면 그 뒤 글 창에서 AdSense 출처와 GA4 출처로 나가는 요청이 0건이다 |
| `FR-262 the consent card does not block the screen` | FR-262 | 카드가 보이는 채로 바탕화면 아이콘을 더블클릭하면 창이 열리고, 글 창 본문을 스크롤할 수 있다 |
| `FR-262 the card leaves the end of a post reachable at width 390` | FR-262 | 폭 390에서 카드가 보이는 채로 글 창을 끝까지 내리면 이전·다음 글 링크와 댓글 자리가 카드의 사각형과 겹치지 않는다. 창 영역 아래에 카드 높이만큼 여백이 있다 (SDD 4.10.12, SCR-20) |
| `FR-270 the card comes back a year after a rejection` | FR-270 | 거부를 저장한 뒤 clock을 366일 뒤로 두고 다시 열면 카드가 보이고, 364일 뒤면 보이지 않는다. 수락을 저장하고 366일 뒤로 두면 보이지 않는다 |
