### 4.11 바탕 장면 (FR-178 ~ FR-183, FR-189, FR-222, FR-223, NFR-31)

2026-11-29 추가. SRS에 FR-176 ~ FR-190, NFR-31 ~ NFR-32가 더해진 뒤 넣었다.

| 항목 | 내용 |
| --- | --- |
| 책임 | 바탕화면에 깔리는 낮·밤 도트 그림을 보여주고, 그 위에 해·달의 빛 번짐, 별, 별똥별, 헛간 불빛을 Canvas로 그린다. 모션 줄이기 설정과 탭 숨김 때 멈춘다 |
| 제공 인터페이스 | 컴포넌트 `Backdrop`. 순수 함수 `sceneAt`, `visibleRect`, `celestialPosition`. FR-178 ~ FR-183, NFR-15, NFR-31. 사용사례: UC-1 |
| 의존 | 셸(화면 모드 `data-theme`, 상단바 높이) |
| 구현 모듈 | `src/scene/Backdrop.tsx`, `geometry.ts`, `effects.ts`, `draw.ts`, `public/scene/day.png`, `night.png` |

#### 4.11.1 구성

층은 둘이고 둘 다 `aria-hidden`이다 (NFR-15).

| 층 | 무엇 | 크기를 맞추는 방법 |
| --- | --- | --- |
| 그림 | 160×90 도트 PNG 두 장(낮, 밤)을 `div`의 배경 그림으로 | `background-size: cover`, `background-position: 50% 30%`, `image-rendering: pixelated` |
| 빛 효과 | 내부 해상도 160×90인 `canvas` | `object-fit: cover`, `object-position: 50% 30%`, `image-rendering: pixelated`. `canvas`는 replaced element라 `object-fit`이 걸리고, 같은 퍼센트 값의 `cover`라 그림과 같은 비율로 확대되고 같은 자리가 잘린다 |

- 낮과 밤은 `<html data-theme>`을 따른다 (FR-178). 그림은 배경 그림이라 CSS 선택자(`[data-theme="dark"]`)로 바꿀 수 있고, 브라우저는 지금 모드의 한 장만 받는다. `<img>`를 두 장 두고 숨기면 두 장 다 받는다. 배경 그림의 `image-rendering: pixelated`가 WebKit에서 먹는지는 화면 테스트(NFR-18)에서 본다. (2026-11-29 변경. 이전에는 그림 층도 `object-fit`으로 맞춘다고 적어 방식이 섞여 있었다) System 모드는 셸이 `data-theme`을 `light`나 `dark`로 풀어 주므로 이 부품은 그 값만 본다.
- 그리는 것은 Canvas 2D API만 쓴다. 3D나 픽셀 그래픽 라이브러리를 쓰지 않는다 (12.1).
- 그릴 내용과 그리는 일을 나눈다. `sceneAt(theme, t, view)`가 시각 `t`(ms)의 장면을 값으로 돌려주고, `draw(ctx, scene)`이 그 값을 그대로 그린다. 시계를 읽는 곳은 `Backdrop`의 반복 한 군데뿐이다.

```ts
type View = { width: number; height: number; topBar: number };   // viewport와 상단바 높이 (px)
type Scene = {
  theme: 'light' | 'dark';
  disc: { x: number; y: number; r: number };     // 해나 달. 160×90 좌표
  glow: number;                                   // 빛 번짐 반지름
  stars: { x: number; y: number; alpha: number }[];          // 밤만
  meteors: { x: number; y: number; length: number; alpha: number }[];   // 밤만. 지금 지나가는 별똥별
  barn: number | null;                            // 헛간 불빛 밝기 0 ~ 1. 낮은 null
  rabbit: { frame: 0 | 1 } | null;                // 달토끼. 밤이고 켜졌을 때만 (4.11.6, 2026-11-29 추가)
};
```

#### 4.11.2 해와 달의 자리 (FR-179)

- 경로: 화면 크기나 상단바 높이가 바뀔 때, 그리고 매 프레임.
- 입력: `View`.
- 처리: `visibleRect(view)`가 `cover`와 `50% 30%`로 확대된 160×90 그림 중 상단바 아래로 실제 보이는 부분을 그림 좌표의 사각형으로 돌려준다. `celestialPosition(view)`는 그 사각형의 오른쪽 위 4분의 1 안, 그 가운데 점을 해·달의 중심으로 잡는다. 원판 반지름을 뺀 만큼 안쪽으로 당겨서 원판이 4분의 1 밖으로 나가지 않게 한다.
- 응답: 160×90 좌표의 중심과 반지름.
- 오류: 해당 없음.
- 두 함수는 순수 함수다. 단위 테스트가 1920×1080과 390×844에서 원판이 보이는 영역의 오른쪽 위 4분의 1 안에 있는지 본다.

#### 4.11.3 빛 효과 (FR-180 ~ FR-183)

전부 `t`의 순수 함수다. 난수는 고정된 seed의 PRNG에서 한 번 뽑아 표로 두고, 그 뒤로는 `t`만으로 값이 정해진다. 같은 `t`면 같은 장면이 나온다.

| 효과 | 값 | FR |
| --- | --- | --- |
| 빛 번짐 | `glow`가 주기 약 4.5초(4,488 ms)의 사인 곡선으로 반지름 9 ~ 11칸 사이에서 커졌다 작아진다. 원판(`disc`)은 반지름 5칸이고 `t`와 무관하다. 회전이 없다. (2026-11-30 변경, Claude Opus 5.5 결정, 개발자 위임. 시안 v49의 `sin(t * 1.4)`에 맞췄다. 이전에는 주기 8초) | FR-180 |
| 별 | 150개. 하늘 띠(`y < 31`) 안에서 별마다 자리, 주기(약 2.1 ~ 12.6초), 위상을 seed에서 뽑는다. `alpha`는 그 별의 주기로 바뀐다. (2026-11-30 변경, Claude Opus 5.5 결정, 개발자 위임. 시안 v49의 속도 0.5 ~ 3 rad/s와 하늘 띠 높이 `y < 31`에 맞췄다. 이전에는 2 ~ 7초, `y < 42`) | FR-181 |
| 별똥별 | seed에서 4 ~ 10초 사이 간격을 차례로 뽑아 시작 시각의 열을 만든다. 시작 뒤 0.7초 동안 왼쪽 아래(초당 -70, +40칸) 대각선으로 7칸 점선 꼬리를 끌며 지나간다. (2026-11-30 변경, Claude Opus 5.5 결정, 개발자 위임. 시안 v49에 맞췄다. 이전에는 0.8초, 오른쪽 아래 10칸 실선) | FR-182 |
| 헛간 불빛 | 밤 그림의 헛간 창과 문 자리(160×90 좌표 (131, 48) 반지름 3, (137, 49)·(140, 49) 반지름 2, (130, 44) 반지름 1)에 `#FFC45C` 원판을 불투명도 0.12 ~ 0.26으로 겹친다. 밝기는 주기 약 5.7초(5,712 ms)로 바뀐다. 낮 장면에는 `null`이라 그리지 않는다. (2026-11-30 변경, Claude Opus 5.5 결정, 개발자 위임. 시안 v49에 맞췄다. 이전에는 주기 5초였고, 코드의 자리는 그림 왼쪽 빈 풀밭(33 ~ 40, 55 ~ 62)이었다) | FR-183 |

- 경로: `sceneAt(theme, t, view)`.
- 입력: 화면 모드, 시각, `View`.
- 처리: 위 표.
- 응답: `Scene`.
- 오류: 해당 없음.
- 주기와 개수는 시안의 값을 옮긴 것이고 `effects.ts`의 상수다. 색과 헛간 불빛 자리는 `draw.ts`의 상수다. 원판은 `arc`가 아니라 한 줄씩 칸을 채워 그려서 확대해도 도트로 보인다. 밤에는 달 무늬(`#DCD2A0`) 세 점, 낮에는 해 위쪽 밝은 원판(`#FFF1B0`)이 붙는다. 원판 색은 해 `#FFE27A`, 달 `#F4EDC2`다. (2026-11-30 추가, Claude Opus 5.5 결정, 개발자 위임. 시안 v49와 대조해 바꿨다. 이전 코드는 해 `#FFF4B0`, 달 `#F2F0DC`, 헛간 `#FFC760`)

#### 4.11.4 반복, 멈춤, 가짜 시계 (NFR-31)

SRS가 SDD에 넘긴 결정 두 가지(탭 숨김 때 멈추기, 가짜 시계로 그리는 방법)를 여기서 정한다.

- 경로: `Backdrop`이 뜬 뒤.
- 입력: `requestAnimationFrame`의 시각, `document.hidden`, `prefers-reduced-motion`.
- 처리:
  - `requestAnimationFrame`으로 돌되 앞 그리기에서 80 ms가 안 지났으면 건너뛴다(초당 약 12번). 효과가 전부 느린 변화라 그 이상은 CPU만 쓴다.
  - `visibilitychange`에서 `document.hidden`이면 반복을 멈추고, 다시 보이면 잇는다. 시안 코드에는 없던 동작이다.
  - `prefers-reduced-motion: reduce`면 `t = 0`의 장면을 한 번만 그리고 반복하지 않는다. 설정이 바뀌면 따라간다. 화면 모드나 화면 크기가 바뀌면 그때 한 번 다시 그린다 (NFR-31).
- 응답: Canvas 그림.
- 오류: Canvas 2D context를 못 얻으면 그림 층만 보인다.
- 테스트: 단위 테스트는 `sceneAt`에 시각 두 개를 넣어 값을 비교한다(FR-180 ~ FR-183의 "가짜 시계로 두 시점"). 60초를 0.1초 간격으로 훑어 별똥별의 수와 간격을 센다. 화면 테스트는 Playwright의 clock으로 시각을 멈추고 Canvas 픽셀을 읽는다. 시계를 주입하는 전역 변수나 query를 제품 코드에 두지 않는다.
- 진행 막대와 NEW! 표시 같은 CSS 애니메이션은 `@media (prefers-reduced-motion: reduce)`에서 `animation: none`으로 멈춘다. 이 규칙은 `src/styles/`의 전역 CSS 한 곳에 있다 (NFR-31).

#### 4.11.5 상태

```mermaid
stateDiagram-v2
  [*] --> 돌기
  돌기 --> 숨김멈춤: 탭이 숨음
  숨김멈춤 --> 돌기: 탭이 다시 보임
  돌기 --> 정지: 모션 줄이기 켬
  숨김멈춤 --> 정지: 모션 줄이기 켬
  정지 --> 돌기: 모션 줄이기 끔
  [*] --> 정지: 처음부터 모션 줄이기
```

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| 돌기 | `visibilitychange`, 탭이 숨음 | 숨김멈춤 |
| 숨김멈춤 | `visibilitychange`, 탭이 보임 | 돌기 |
| 돌기, 숨김멈춤 | 모션 줄이기 켬 | 정지 (`t = 0` 한 장) |
| 정지 | 모션 줄이기 끔 | 돌기 |
| 정지 | 화면 모드나 화면 크기 바뀜 | 정지 (한 번 다시 그림) |

#### 4.11.6 달토끼 (FR-189, FR-222, FR-223)

(2026-11-29 변경. 이전에는 제목이 "4.11.6 2차"였고 두 문장뿐이었다.)

- 경로: 바탕화면 빈 곳의 클릭.
- 입력: 클릭 좌표, 화면 모드, `View`.
- 처리: 횟수와 `rabbit`은 `SceneProvider`(`src/scene/SceneProvider.tsx`)가 갖는다. `SceneProvider`는 `layout.tsx`에서 `Backdrop`과 `ShellProvider`를 함께 감싼다. `Backdrop`이 `ShellProvider` 밖에 있어서, 둘을 감싸는 자리가 아니면 `Desktop`이 `Backdrop`에 닿을 길이 없다. `Desktop`의 빈 곳 클릭 처리(FR-5)가 `useScene().moonClick(point)`을 부르고, `SceneProvider`는 `moonHit(point, view, theme)`가 참이면 횟수를 1 올린다. `moonHit`은 viewport 좌표를 `visibleRect`로 160×90 좌표로 바꿔 달 원판(`celestialPosition`) 안인지 본다. 낮 장면이면 언제나 거짓이다 (FR-222). 횟수가 5가 되면 `rabbit`을 켠다 (FR-189).
- 응답: `sceneAt`은 넷째 인자로 `rabbit: boolean`을 받는다(`sceneAt(theme, t, view, rabbit)`. 4.11.1의 시그니처에 인자 하나를 더한다). 참이고 밤 장면이면 `Scene.rabbit = { frame }`을, 아니면 `null`을 돌려주고, `draw`가 달 원판 위에 토끼 도트를 그린다. `frame`은 `t`를 400 ms로 나눈 몫의 홀짝이라 방아를 올린 그림과 내린 그림이 번갈아 나온다 (FR-223). 정지 상태(모션 줄이기)에서는 `t = 0`이라 한 장이다 (NFR-31).
- 오류: 해당 없음.
- 횟수와 `rabbit`은 `SceneProvider`의 메모리 상태다. 저장소에 쓰지 않으므로 문서를 다시 불러오면 사라진다. 화면 모드를 낮으로 바꾸면 그려지지 않을 뿐 값은 남아, 밤으로 돌아오면 다시 보인다.
- 토끼 그림은 `draw.ts` 안의 직접 찍은 도트 배열 두 장이다 (DR-13).
- 달은 `button`이 아니고 접근성 트리에 없다. 숨겨 둔 장난이라 NFR-14가 말하는 "누를 수 있는 것"에 넣지 않는다. 창에 가려진 달은 누를 수 없다.

| 상태 | 이벤트 | 다음 상태 |
| --- | --- | --- |
| 횟수 n (n < 4) | 밤 장면에서 달 안을 누름 | 횟수 n + 1 |
| 횟수 4 | 밤 장면에서 달 안을 누름 | 토끼 있음 |
| 횟수 n, 토끼 있음 | 달 바깥을 누름, 낮 장면에서 누름 | 그대로 |
| 토끼 있음 | 문서를 다시 불러옴 | 횟수 0 |
