## 6. 다음 차수 테스트

이 프로젝트는 차수를 나누지 않는다 (SPMP 8.1, 2026-11-29 개발자 결정). 그래서 다음 차수가 없고, 차수별 시나리오 파일도 없다. 절 번호가 밀리지 않게 이 절은 남기고, 구현 PR이 테스트 행을 더하는 자리로 쓴다.

| 파일 | 차수 | 상태 |
| --- | --- | --- |
| 해당 없음 | 차수 없음 | |

요구사항 전부의 테스트 계획은 이미 2 ~ 5절과 8절에 테스트 수준으로 있다. 이 절의 표는 계획이 아니라 실제로 쓴 테스트의 기록이다. 규칙은 다음과 같다.

- 구현은 SPMP 3의 구현 순서 표를 따른다. 아래 소절이 그 순서 하나씩이다.
- 구현 PR은 자기가 더한 테스트를 그 순서의 표에 행으로 더한다. 행은 테스트 이름, 테스트 파일, 요구사항 ID, 기대를 적고 `(#PR)`로 끝난다. 2 ~ 5절의 계획 행과 이름이 다르게 쓰였으면 같은 PR에서 계획 행을 고친다.
- 계획에 없던 테스트를 더했으면 2 ~ 5절에도 행을 더한다. 계획 행을 구현하지 않기로 했으면 그 행을 지우지 않고 날짜와 이유를 붙인다.
- 한 순서의 요구사항이 전부 이 표에 나오면 9절의 그 묶음을 확인한다.
- PR 본문은 다룬 요구사항 ID와 `npm run check:trace`의 결과(테스트가 없는 요구사항 수)를 적는다.

### 6.1 순서 1: 자산 옮기기

대상: `docs/assets.md`와 `public/`의 그림, 글꼴, 커서 (NFR-22, DR-13). 구현 전이다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
|  |  |  |  |

### 6.1a 순서 1a: container image 빌드와 container 시험

(2026-11-30 추가. SPMP 3이 image 빌드(Dockerfile, tag)를 순서 3에서 순서 1 뒤로 당겼다)

대상: FR-272, FR-273, FR-279, FR-280, NFR-6, NFR-39, NFR-42, NFR-44, DR-16. 구현 전이다. 앱이 빈 화면 하나일 때부터 image를 빌드해 container 시험(3.9)을 cluster 없이 CI와 로컬에서 돌린다. fixture 글을 보는 기대는 순서 2의 콘텐츠 읽기가 들어온 뒤에 통과한다. tag(FR-273)와 빌드 실패 때 push하지 않는 것(NFR-6)은 빌드 script 단위로 가짜 명령을 써서 시험한다. CI는 image를 push하지 않는다. 빌드 Job과 GHCR push는 순서 3이고, 실제 cluster에서는 8절이 본다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
| `FR-273 contentHash is the same for the same files in any order` | `tests/unit/deploy/content-hash.test.ts` | FR-273 | 통과 (#43) |
| `FR-273 contentHash changes when one file changes or moves` | `tests/unit/deploy/content-hash.test.ts` | FR-273 | 통과 (#43) |
| `FR-273 content-hash.mjs prints the hash and fails on a missing folder` | `tests/unit/deploy/content-hash.test.ts` | FR-273 | 통과 (#43) |
| `FR-273 imageTag is the code sha7 and the content hash7 joined by a dash` | `tests/unit/deploy/content-hash.test.ts` | FR-273 | 통과 (#43) |
| `FR-272 the container serves the home page with no mount and holds no mdx` | `tests/deploy/image/container.test.ts` | FR-272, DR-16 | 통과 (#43) |
| `FR-272 the image serves the fixture posts without a content mount` | `tests/deploy/image/container.test.ts` | FR-272, DR-16 | todo. 순서 2의 콘텐츠 읽기가 들어온 PR이 채운다 (#43) |
| `FR-279 the container listens on one port only` | `tests/deploy/image/container.test.ts` | FR-279 | 통과 (#43) |
| `FR-280 the health URL answers 200 only once the server is ready` | `tests/deploy/image/container.test.ts` | FR-280 | 통과. 첫 200 뒤 fixture 글 주소 확인은 todo 행 `FR-280 after the first health 200 a fixture post answers 200`으로 남겼고 순서 2가 채운다 (#43) |
| `FR-280 the liveness path answers 200 with no-store` | `tests/deploy/image/container.test.ts` | FR-280 | 통과 (#43) |
| `NFR-39 node in the image is major 24` | `tests/deploy/image/container.test.ts` | NFR-39 | 통과 (#43) |
| `NFR-42 the container runs as a non-root user` | `tests/deploy/image/container.test.ts` | NFR-42 | 통과 (#43) |
| `NFR-42 the source uses neither draft mode nor server actions` | `tests/unit/deploy/next-keys.test.ts` | NFR-42 | 통과 (#43) |
| `NFR-42 no image layer holds a secret` | `tests/deploy/image/secrets.test.ts` | NFR-42 | 통과. 허용 목록은 Next.js가 빌드마다 만드는 키 파일 셋과 base image의 Node.js 헤더 폴더다 (3.9) (#43) |
| `NFR-44 the container writes no request line to stdout` | `tests/deploy/image/container.test.ts` | NFR-44 | 통과 (#43) |

### 6.2 순서 2: 콘텐츠 읽기, 셸, 창 관리자, 창 화면, 바탕 장면, 주소와 검색 색인

대상: FR-1 ~ FR-140, FR-150 ~ FR-188 중 FR-172를 뺀 것. FR-141과 FR-172는 순서 3이다. 구현 전이다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
|  |  |  |  |

### 6.3 순서 3: 빌드 Job과 cluster 배포, CDN, 점검 판정 설정, 공지사항, 개인정보처리방침

(2026-11-30 변경. 이전 제목은 "순서 3: 서버 배포, CDN, 점검 화면, 공지사항"이었고 대상에 FR-232 ~ FR-236이 있었다. 점검 화면은 seren-infra로 옮겼다. SPMP 3의 순서 3을 따르되, SPMP의 "점검 화면 HTML과 경로 규칙"은 SRS FR-285 변경(점검 화면 HTML은 seren-infra가 갖는다)에 맞춰 "점검 판정 설정"으로 적었다) (2026-11-30 같은 날 변경. image 빌드(Dockerfile, tag)와 container 시험을 6.1a로 옮겼다. 이전 제목은 "순서 3: container image 빌드와 cluster 배포, CDN, 점검 판정 설정, 공지사항, 개인정보처리방침"이었다)

대상: FR-141, FR-172, FR-274 ~ FR-278, FR-281 ~ FR-287, FR-237, FR-248, NFR-40, NFR-41, NFR-43, NFR-45 (2026-11-30 변경. 이전에는 NFR-44까지였고, 같은 날 NFR-45를 더한 뒤 FR-272, FR-273, FR-279, FR-280, NFR-39, NFR-42, NFR-44, DR-16을 6.1a로 옮겼다), FR-142, FR-143, FR-191 ~ FR-206, 개인정보처리방침 창 FR-249 ~ FR-254, FR-268과 DR-17. 구현 전이다. contract 대조(3.10)와 리허설은 seren-infra에 `projects/kibotos-blog/`가 생긴 뒤에 돈다 (SPMP 3). 방침 창의 "동의 다시 선택" 버튼(FR-261)은 순서 5에서 들어간다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
|  |  |  |  |

### 6.4 순서 4: 부팅 화면, 우클릭 메뉴, NEW! 표시, 달토끼, 공유 카드 이미지

대상: FR-144 ~ FR-148, FR-189, FR-207 ~ FR-226, FR-242 ~ FR-247. 구현 전이다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
|  |  |  |  |

### 6.5 순서 5: 개인정보 동의 카드, AdSense 광고 단위, 쿠키를 쓰는 방문 분석

대상: FR-255 ~ FR-267, FR-270, FR-271, FR-149, FR-190, FR-228 ~ FR-231, FR-269. 구현 전이다. FR-227은 삭제됐다. 셋은 같이 들어간다 (SPMP 3). 코드와 가짜 값 테스트는 사이트 승인 전에도 쓸 수 있다. 실제 광고는 승인 뒤 8절에서 본다. 쿠키를 쓰는 방문 분석은 Google Analytics 4다 (FR-263 ~ FR-267). 방침의 giscus 문단(FR-268)은 방침 문안이라 순서 3에서 들어간다.

| 테스트 | 파일 | SRS | 기대 (#PR) |
| --- | --- | --- | --- |
|  |  |  |  |

### 6.6 순서 6: (삭제)

(2026-11-30 삭제. SPMP 3의 순서 6이 지워졌다. 장애 대비 노드 구조가 없어졌고 노드와 failover는 seren-infra 몫이다. 이전 제목은 "순서 6: Google Cloud 노드 배포"였고 대상은 FR-238 ~ FR-241이었다. 절 번호가 밀리지 않게 제목만 남긴다)
