### 5.3 `src/shell/`, `src/i18n/`

#### 5.3.1 타입

| 타입 | 책임 | 요구사항 |
| --- | --- | --- |
| `ShellData` | 셸이 처음 받는 데이터 (4.2.1) | FR-3, FR-36, FR-74, FR-92 |
| `FeedRef` | `{ id, label, url, locale, tag? }` | FR-92 |
| `ThemeMode` | `'light' \| 'dark' \| 'system'` | FR-107 |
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
- 요구사항: FR-105, DR-9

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
| `TopBar` | 로고, 검색칸, Languages, 화면 모드 | FR-1, FR-82 |
| `DropdownMenu` | 버튼과 내려오는 목록. Languages와 화면 모드가 같이 쓴다 | FR-102, FR-107, FR-108 |
| `LanguageMenu` | Korean, English와 ✓ | FR-102 ~ FR-104 |
| `ThemeMenu` | Light, Dark, System | FR-107, FR-108 |
| `Desktop` | 아이콘 격자와 빈 곳 클릭 | FR-2, FR-5 |
| `DesktopIcon` | 아이콘 하나. 선택 표시, 더블클릭과 탭 | FR-3, FR-4, FR-6, FR-7 |
| `Taskbar` | 메뉴 버튼, 주 메뉴 버튼, 창 버튼, 트레이 | FR-8 ~ FR-13, FR-20 |
| `StartMenu` | 계단식 메뉴 | FR-16 ~ FR-19, FR-150 |
| `Tray` | 날짜와 시각. 브라우저에서만 채운다 | FR-14, FR-15 |
| `Backdrop` | 하늘, 구름, 별, 달, 도심. `aria-hidden` | NFR-15 |
| `Analytics` | 방문 분석 beacon script | FR-175 |

##### useSelection

- 시그니처: `useSelection(): { selectedId: string | null; select: (id: string) => void; clear: () => void }`
- 반환·예외: 한 번에 하나만 선택되는 선택 상태. 바탕화면과 폴더 창이 각자 하나씩 쓴다.
- 요구사항: FR-4, FR-5, FR-52, FR-53
