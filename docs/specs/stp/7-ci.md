## 7. CI

CI는 GitHub Actions다. fixture 콘텐츠로 빌드하고 테스트만 한다. 시크릿이 없고 배포하지 않는다. 배포는 운영자가 서버에서 `deploy` 명령으로 한다 (SDD 11).

| 브랜치 | 어디서 따서 | 어디로 | CI |
| --- | --- | --- | --- |
| 작업 브랜치 (`feat/…`, `fix/…`, `docs/…`) | `main` | `main` (PR) | PR마다 7.1의 작업 전부 |
| `main` | | 서버 (운영자가 손으로 `deploy`) | push마다 7.1의 작업 전부. 배포 작업은 없다. 문서는 `docs-sync` 워크플로가 따로 빌드한다 |

### 7.1 작업

워크플로 파일은 `.github/workflows/ci.yml` 하나다. 작업마다 Node.js 24(서버와 같은 LTS, SDD 12.1)를 깔고 `npm ci`를 돈다. 작업은 서로 기다리지 않고 같이 돈다.

1. `static`: `npm run lint`, `npm run typecheck`, `npm run check:test-names` (NFR-23), `npm run check:trace`, `npm run check:strings` (NFR-32), `npm run check:assets` (NFR-22), `npm run check:repo` (NFR-11의 내부 주소 패턴), gitleaks로 PR의 커밋 범위 검사 (NFR-11의 시크릿).
2. `unit`: `npm test`. 단위 테스트와 화면(컴포넌트) 테스트다.
3. `build`: `npm run test:build`. fixture로 빌드하고 `next start`를 띄워 3.1 ~ 3.5를 돈다. 이어서 `npm run test:deploy`로 3.7을 돈다. 이 작업은 콘텐츠 폴더가 없는 환경에서 도는 것 자체가 NFR-25의 측정이다.
4. `e2e`: 엔진 셋(chromium, firefox, webkit)의 matrix다. 엔진마다 fixture로 빌드하고 `npm run test:screen`과 `npm run test:e2e`를 돈다. axe 검사(NFR-14, NFR-16)가 여기 들어 있다. 실패하면 Playwright의 trace와 화면 캡처를 artifact로 올린다.
5. `ads`: `npm run test:ads`. 가짜 광고 설정 값을 준 빌드에서 3.6과 4.2의 광고 행을 chromium으로 돈다.
6. `lighthouse`: `npm run test:lighthouse`. fixture 글 주소 3개의 모바일 Performance 점수 중앙값을 찍고 보고서를 artifact로 올린다 (NFR-1). 통과 기준으로 쓰지 않는다. GitHub의 공용 runner는 실행마다 성능이 달라 같은 코드의 점수가 흔들리기 때문이다. 80점 판정은 8절에서 실제 주소로 한다.

공통 규칙.

- 워크플로의 권한은 `contents: read`뿐이다. 시크릿을 쓰지 않으므로 fork에서 온 PR도 같은 작업을 돈다.
- 남이 만든 action은 commit SHA로 고정한다. tag는 주인이 옮길 수 있어, 옮겨진 tag가 CI에서 다른 코드를 돌릴 수 있다.
- 테스트가 외부로 요청을 보내지 않으므로 (1.2) CI의 결과는 외부 서비스 상태와 무관하다. 외부로 나가는 것은 `npm ci`와 Playwright 브라우저 내려받기뿐이다.
- 문서만 바뀐 PR에서 작업을 건너뛰는 설정은 두지 않는다. 필수 검사가 건너뛴 상태로 남으면 merge가 막힌다. 작업마다 걸리는 시간은 아직 안 쟀다. 구현 뒤에 재고, 길면 그때 줄이는 방법을 정한다.
- `docs-sync` 워크플로는 이 문서의 범위가 아니다. Drive 폴더와 Google Docs가 생기기 전까지 HTML만 빌드한다 (SPMP 8.2).

### 7.2 필수 검사

- `main`의 브랜치 보호에 필수 check로 거는 것: `static`, `unit`, `build`, `e2e`(엔진 셋 전부), `ads`. lint, type check, 테스트가 이 다섯에 들어 있다 (NFR-24).
- `lighthouse`는 필수가 아니다.
- 브랜치 보호는 레포 설정이라 의뢰인 계정으로 건다. 아직 걸지 않았다. 워크플로 파일이 `main`에 들어가 check 이름이 생긴 뒤에 건다. 걸린 뒤 NFR-24의 확인은 `gh api repos/<owner>/<repo>/branches/main/protection`의 필수 check 목록이 위 다섯과 같은지다 (8절).
- `main`에 직접 push하지 않는다. 문서 PR도 같은 검사를 거친다.
