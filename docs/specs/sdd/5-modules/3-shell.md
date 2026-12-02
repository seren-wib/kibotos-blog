### 5.3 `src/shell/`, `src/i18n/`, `src/scene/`

#### 5.3.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `ShellData` | 셸이 처음 받는 데이터 (4.2.1) | FR-3, FR-36, FR-74, FR-92 |
| `FeedRef` | `{ id, label, url, locale, tag? }` | FR-92 |
| `ThemeMode` | `'light' \| 'dark' \| 'system'` | FR-107 |
| `ReadingFont`, `ReadingSize` | 설정 메뉴의 글꼴 id와 글자 크기(px 문자열) (2026-12-02 추가) | FR-289, FR-290 |
| `Dictionary` | 화면 문자열 사전의 모양. `kr.ts`와 `en.ts`가 이 타입을 만족한다 | FR-105 |

#### 5.3.2 `theme.ts`

##### resolveTheme

- 시그니처: `resolveTheme(mode: ThemeMode, systemDark: boolean): 'light' | 'dark'`
- 반환·예외: 화면에 적용할 테마.
- 요구사항: FR-108, FR-110

##### themeInitScript

- 시그니처: `themeInitScript(): string`
- 반환·예외: `<head>`에 넣는 inline script 문자열. localStorage `theme`을 읽어 첫 그리기 전에 `data-theme`을 붙인다. 빌드마다 같은 문자열이다.
- 요구사항: FR-109

##### useTheme

(2026-11-30 변경. `theme.ts`에서 `useTheme.ts`로 옮겼다. server인 `layout.tsx`가 `themeInitScript`를 쓰려고 `theme.ts`를 읽는데, 같은 파일에 hook이 있으면 빌드가 막힌다)

- 시그니처: `useTheme(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void }`
- 반환·예외: 지금 모드와 바꾸는 함수. 바꾸면 localStorage와 `data-theme`을 같이 바꾼다.
- 요구사항: FR-107, FR-108, FR-109

#### 5.3.3 `locale.ts`

##### otherLocalePath

- 시그니처: `otherLocalePath(pathname: string, target: Locale, hasTranslation: boolean): string`
- 반환·예외: 같은 화면의 다른 언어 주소. 글 주소인데 번역이 없으면 `/<target>/`.
- 요구사항: FR-103, FR-104

##### preferredLocale

- 시그니처: `preferredLocale(acceptLanguage: string | null): Locale`
- 반환·예외: 한국어가 있으면 `kr`, 없거나 `null`이면 `en`. `src/proxy.ts`가 쓴다.
- 요구사항: FR-129

#### 5.3.4 `src/i18n/`

##### getDictionary

- 시그니처: `getDictionary(locale: Locale): Dictionary`
- 반환·예외: 그 언어의 화면 문자열 사전.
- 요구사항: FR-105, DR-9, NFR-32

##### count (사전 항목)

- 시그니처: `dictionary.count.posts(n: number): string`, `dictionary.count.terms(n: number): string`
- 반환·예외: 그 언어의 개수 표기. 영어는 1이면 단수, 그 밖은 복수다.
- 요구사항: FR-188

#### 5.3.5 `clock.ts`

##### formatDate

- 시그니처: `formatDate(now: Date): string`
- 반환·예외: 기기 시간대 기준 `YYYY-MM-DD`.
- 요구사항: FR-14, DR-10

##### formatTime

- 시그니처: `formatTime(now: Date): string`
- 반환·예외: 기기 시간대 기준 `HH:MM`.
- 요구사항: FR-15

#### 5.3.6 컴포넌트

| 컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `ShellProvider` | `ShellData`와 사전을 context로 내려 준다 | FR-3, FR-105 |
| `TopBar` | 로고, 검색칸, 설정, 화면 모드 (2026-12-02 변경. 이전에는 설정 자리에 Languages) | FR-1, FR-82 |
| `DropdownMenu` | 버튼과 내려오는 목록. 설정 메뉴와 화면 모드가 같이 쓴다 (2026-12-02 변경) | FR-102, FR-107, FR-108, FR-288 |
| `SettingsMenu` | 설정 버튼과 언어, 글꼴, 글자 크기 세 묶음. 글꼴과 크기를 골라도 닫지 않는다 (2026-12-02 추가) | FR-288 ~ FR-290 |
| `LanguageItems` | 설정 메뉴의 언어 묶음: Korean, English와 ✓. 일반 링크 (2026-12-02 변경. 이전에는 상단바 버튼을 가진 `LanguageMenu`였다) | FR-102 ~ FR-104 |
| `ThemeMenu` | Light, Dark, System. 현재 모드의 14×14 inline SVG 아이콘(`ThemeIcon`: sun, moon, monitor) 표시 (2026-12-01 보강, PR #105) | FR-107, FR-108 |
| `Desktop` | 아이콘 격자와 빈 곳 클릭 | FR-2, FR-5 |
| `DesktopIcon` | 아이콘 하나. 선택 표시, 더블클릭과 탭 | FR-3, FR-4, FR-6, FR-7 |
| `Taskbar` | 메뉴 버튼, 주 메뉴 버튼, 창 버튼, 트레이. 한 줄 유지, 버튼 말줄임과 `title` | FR-8 ~ FR-13, FR-20, FR-176, FR-177 |
| `StartMenu` | 계단식 메뉴 | FR-16 ~ FR-19, FR-150 |
| `Tray` | 날짜와 시각. 브라우저에서만 채운다 | FR-14, FR-15 |
| `Analytics` | 방문 분석 beacon script | FR-175 |
| `ShellWindows` | `WindowManager`와 셸 요소(`TopBar`, `Desktop`, `Taskbar`, `ConsentCard` 등)를 묶어 client 쪽 창 수명주기를 연결한다 (`builtData.ts`, `data.ts`로 `ShellData` 제공, 2026-12-01 추가) | FR-1 ~ FR-35 |

##### useSelection

- 시그니처: `useSelection(): { selectedId: string | null; select: (id: string) => void; clear: () => void }`
- 반환·예외: 한 번에 하나만 선택되는 선택 상태. 바탕화면과 폴더 창이 각자 하나씩 쓴다.
- 요구사항: FR-4, FR-5, FR-52, FR-53

#### 5.3.7 `src/scene/` (2026-11-29 추가)

| 타입·컴포넌트 | 책임 | 요구사항 |
| --- | --- | --- |
| `View`, `Scene` | 화면 크기와 그릴 장면의 값 (4.11.1) | FR-179 ~ FR-183 |
| `Backdrop` | 그림 층과 Canvas 층. 반복, 탭 숨김과 모션 줄이기 때 멈춤. `aria-hidden` | FR-178, NFR-15, NFR-31 |

##### visibleRect

- 시그니처: `visibleRect(view: View): { x: number; y: number; w: number; h: number }`
- 반환·예외: 160×90 그림 중 상단바 아래로 보이는 부분. 그림 좌표.
- 요구사항: FR-179

##### celestialPosition

- 시그니처: `celestialPosition(view: View): { x: number; y: number; r: number }`
- 반환·예외: 해·달 원판의 중심과 반지름. 보이는 부분의 오른쪽 위 4분의 1 안에 있다.
- 요구사항: FR-179

##### sceneAt

- 시그니처: `sceneAt(theme: 'light' | 'dark', t: number, view: View): Scene`
- 반환·예외: 시각 `t`(ms)의 장면. 같은 입력이면 같은 값이다.
- 요구사항: FR-180, FR-181, FR-182, FR-183

##### draw

- 시그니처: `draw(ctx: CanvasRenderingContext2D, scene: Scene): void`
- 반환·예외: 160×90 Canvas에 장면을 그린다.
- 요구사항: FR-180 ~ FR-183

내부 함수:

- `_stars`: seed에서 별 150개의 자리, 주기, 위상을 뽑는다
- `_meteorTimes`: seed에서 별똥별 시작 시각의 열을 만든다
- `_prng`: 고정 seed 난수

#### 5.3.8 `reading.ts`, `useReading.ts` (2026-12-02 추가)

##### READING_FONTS, READING_SIZES

- 시그니처: `READING_FONTS: readonly ReadingFont[]` (`noto-sans-kr`, `ibm-plex-sans-kr`, `nanum-gothic`, `nanum-myeongjo`, `galmuri11`), `READING_SIZES: readonly ReadingSize[]` (`14`, `16`, `18`, `20`), `DEFAULT_READING: { font: 'noto-sans-kr', size: '16' }`
- 반환·예외: 설정 메뉴의 순서와 기본값. 첫 값이 메뉴 첫 줄이다.
- 요구사항: FR-289, FR-290

##### readingInitScript

- 시그니처: `readingInitScript(): string`
- 반환·예외: `<head>`에 넣는 inline script 문자열. localStorage `reading-font`, `reading-size`를 읽어 목록에 있는 값이면 첫 그리기 전에 `<html>`의 `data-reading-font`, `data-reading-size`로 붙인다. 목록 밖이거나 저장소가 막히면 아무것도 붙이지 않고 CSS 기본값이 쓰인다. 빌드마다 같은 문자열이다.
- 요구사항: FR-291

##### useReading

- 시그니처: `useReading(): { font: ReadingFont; size: ReadingSize; setFont(font: ReadingFont): void; setSize(size: ReadingSize): void }`
- 반환·예외: 지금 값과 바꾸는 함수. 바꾸면 localStorage와 `<html>`의 두 속성을 같이 바꾼다. 저장소가 막히면 그 페이지의 메모리에만 둔다.
- 요구사항: FR-289, FR-290, FR-291
