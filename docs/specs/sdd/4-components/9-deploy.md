### 4.9 배포와 edge (FR-141, FR-172, FR-238 ~ FR-241)

| 항목 | 내용 |
| --- | --- |
| 책임 | 콘텐츠와 코드의 변경을 명령 하나로 사이트에 반영한다. 실패하면 이전 빌드가 계속 나가게 하고, 반영 중에도 요청이 실패하지 않게 한다. Cloudflare edge의 cache와 redirect 규칙을 정한다 |
| 제공 인터페이스 | 서버 명령 `deploy`, `deploy rollback`, `deploy node add`, `deploy node remove`, `deploy status`. Cloudflare 설정 표. FR-141, FR-172, FR-238 ~ FR-241, NFR-4 ~ NFR-9, NFR-36 ~ NFR-38. 사용사례: UC-9, UC-10, UC-14 (2026-11-29 변경. 노드 명령 셋과 그 요구사항을 더했다) |
| 의존 | 콘텐츠 파이프라인(검사, 빌드), 주소와 검색 색인(redirect 규칙, 응답 헤더) |
| 구현 모듈 | `deploy/deploy.sh`, `deploy/kibotos-blog@.service`, `deploy/nginx.conf`, `deploy/cloudflare.md`(규칙 값. 계정 정보 없음) |

절차의 세부(설치, 계정 작업, 복구 연습)는 SIP와 SMP가 맡는다. 이 절은 구조와 순서를 정한다.

#### 4.9.1 구성

서버에는 Next.js 프로세스가 둘까지 뜬다. systemd 템플릿 unit `kibotos-blog@blue`, `kibotos-blog@green`이고 각자 loopback의 다른 포트에 붙는다. nginx는 loopback의 한 포트에서 받아 지금 활성인 쪽으로 넘긴다. 활성 쪽은 nginx가 include하는 한 줄짜리 파일이 정한다.

```
cloudflared ──> nginx (loopback) ──> kibotos-blog@blue  (loopback, 포트 A)   current release
                                └──> kibotos-blog@green (loopback, 포트 B)   새 release (배포 중에만)
```

- nginx는 넘기기만 한다. 응답 헤더, redirect, cache 헤더는 전부 Next.js가 정한다. 그래야 로컬과 CI의 `next start`가 서버와 같은 응답을 낸다.
- 옛 빌드의 JS chunk도 Next.js가 준다. 배포 명령이 직전 release들의 `.next/static` 파일을 새 release에 복사해 두기 때문이다(4.9.2의 4단계). `next start`는 `.next/static`에 있는 파일이면 이 빌드가 만든 것이 아니어도 immutable header로 준다 (3.1, 2026-11-29 확인). 그래서 nginx에 `/_next/static/` 규칙을 따로 두지 않는다.
- 서버는 재부팅 뒤 `current` release의 프로세스, nginx, `cloudflared`가 systemd로 다시 뜬다.

#### 4.9.2 배포 명령 (FR-141, NFR-6, NFR-7)

- 경로: 운영자가 서버에서 `deploy`를 돌린다.
- 입력: 레포의 `main`, 콘텐츠 폴더, 환경 변수 파일.
- 처리:

| 순서 | 하는 일 | 실패하면 |
| --- | --- | --- |
| 1 | 다른 배포가 돌고 있지 않은지 lock 파일로 확인한다 | 끝낸다 |
| 2 | `repo/`에서 `git pull --ff-only` | 끝낸다. 사이트는 그대로다 |
| 3 | `releases/<시각>/`에 코드 사본을 만들고 `npm ci` | release 폴더를 지우고 끝낸다 |
| 4 | `npm run build` (콘텐츠 검사 → 이미지 연결 → 정적 데이터 파일 → `next build`). 빌드가 끝나면 이 빌드가 만든 `.next/static` 파일 목록을 `static-own.txt`로 남기고, 직전 두 release의 `static-own.txt`에 적힌 파일을 새 release의 `.next/static`에 덮어쓰지 않고 복사한다 (2026-11-29 추가) | release 폴더를 지우고 끝낸다. 이전 빌드가 계속 나간다 (NFR-6) |
| 5 | 쉬고 있는 색(blue나 green)을 새 release로 띄운다 | 그 프로세스를 내리고 끝낸다 |
| 6 | 새 프로세스에 직접 `/kr/`, `/en/`, 최신 글 주소 하나, `/feed.xml`을 요청해 200인지 본다 | 그 프로세스를 내리고 끝낸다 |
| 7 | nginx의 활성 포트 파일을 바꾸고 `nginx -s reload` 한다. 진행 중이던 요청은 옛 worker가 끝까지 처리한다 (NFR-7) | 파일을 되돌리고 reload |
| 8 | `current` symlink를 새 release로 바꾼다 | |
| 9 | 30초 뒤 옛 색의 프로세스를 내린다 | |
| 10 | Cloudflare API로 cache를 전부 비운다 | 경고를 찍는다. 사이트는 새 빌드로 돌고, edge에는 옛 응답이 남아 있다. 다시 돌리면 된다 |
| 11 | 사이트맵의 주소와 정적 데이터 파일을 공개 주소로 한 번씩 받아 edge cache를 채운다 | 경고만 찍는다 |
| 12 | release를 최근 3개만 남기고 지운다 | |

- 응답: 단계마다 한 줄씩 찍고, 끝에 걸린 시간과 반영된 글 수를 찍는다. 성공하면 0으로 끝난다.
- 오류: 표의 "실패하면" 열. 7단계 전에 실패하면 방문자가 보는 것은 아무것도 바뀌지 않는다.
- `deploy rollback`은 `releases/`의 직전 release로 5 ~ 11단계를 돈다. 빌드는 하지 않는다.
- 옛 chunk를 남기는 이유: 7단계 전환부터 10단계 cache 비우기 사이에는 edge가 옛 HTML을 주고, 비운 뒤에도 옛 HTML을 띄워 둔 탭이 창을 열면 옛 chunk(`next/dynamic`으로 나눈 플레이그라운드 등)를 받는다. 새 빌드만 있으면 그 요청이 404가 되어 NFR-7에 어긋난다. 직전 두 release가 직접 빌드한 파일만 복사하므로 파일 수는 release 세 개 분량에서 멈춘다. 배포가 두 번 더 지난 뒤에도 띄워 둔 탭은 받기 실패 화면(SCR-12-03)이 뜨고, 다시 시도는 문서를 새로 받는다 (2026-11-29 추가).
- 코드만 바뀐 배포와 콘텐츠만 바뀐 배포가 같은 명령이다. 콘텐츠가 바뀌면 운영자가 이 명령을 돌려야 사이트에 나간다. 폴더를 감시해 자동으로 돌리지 않는다 (12.1).

#### 4.9.3 Cloudflare edge 설정 (NFR-4, NFR-5, NFR-8, NFR-9, FR-172)

값은 `deploy/cloudflare.md`에 적고 SIP가 적용 절차를 맡는다. Tunnel, Cache Rule, Single Redirect 두 개는 시험용 hostname에서 같은 값으로 돌려 봤다 (3.2). (2026-11-29 변경. 이전에는 3.2에서 확인 전인 항목은 돌려 본 뒤 확정한다고 적었다)

| 설정 | 값 | 요구사항 |
| --- | --- | --- |
| Tunnel public hostname | `kibotos.dev` → 서버 loopback의 nginx 포트 (HTTP) | NFR-9 |
| Always Use HTTPS | 켬 | NFR-8 |
| Cache Rule | hostname이 `kibotos.dev`인 요청 전부: Eligible for cache. Edge TTL은 서버의 `Cache-Control`을 따르고, 헤더가 없으면 cache하지 않는다 | NFR-5 |
| Single Redirect 1 | path가 `/`이고 `Accept-Language`에 한국어가 있으면 `/kr/`로 307 | FR-129, FR-172 |
| Single Redirect 2 | path가 `/`이면(1에 안 걸린 나머지) `/en/`으로 307 | FR-129, FR-172 |
| Web Analytics | 사이트 등록. 자동 주입은 끔 | FR-175 |
| Browser Cache TTL | Respect Existing Headers. 기본값이면 edge가 `max-age`가 없는 응답에 `max-age=14400`을 붙인다(3.2에서 잰 값). 그러면 브라우저가 옛 HTML과 데이터 파일을 4시간 쓴다 (2026-11-29 추가) | NFR-5, 8절 |
| Worker route (2026-11-29 추가. 3.3에서 확인) | `kibotos.dev/*` → 점검 화면 Worker. 하루 한도를 넘었을 때의 처리는 Fail open (4.12) | FR-232 ~ FR-237, FR-248 |

서버가 붙이는 `Cache-Control`은 다음과 같다. edge가 이 값을 따른다.

| 응답 | `Cache-Control` | 근거 |
| --- | --- | --- |
| prerender된 HTML과 RSC payload | `s-maxage=31536000` (Next.js 기본값, 3.1) | 배포 때 전부 비우므로 길게 둔다 |
| `/data/**`, 피드, `sitemap.xml`, `robots.txt`, `ads.txt` | `public, max-age=0, s-maxage=31536000` | edge에는 남기고 브라우저는 매번 확인한다 |
| `/_next/static/**` | `public, max-age=31536000, immutable` (Next.js 기본값) | 파일 이름에 hash가 있다 |
| 그림 전부: `/static/images/**`, 바탕 장면 그림, 로고, 커서, favicon, 공용 OG 그림, 글마다 공유 카드 `/og/**` (2026-11-29 추가) | `public, max-age=31536000, immutable` | NFR-4. 바꿀 때는 파일 이름을 바꾼다 |
| 글꼴 | `public, max-age=31536000, immutable` | NFR-4. 파일 이름에 버전을 넣는다(`galmuri11-2.40.3-400.woff2`) |
| 플레이그라운드 엔진 `/static/playground/<엔진>-<버전>/**` (sql.js, Pyodide) | `public, max-age=31536000, immutable` | 폴더 이름에 버전이 있다. 서버가 꺼져도 edge에 남는다 |
| giscus 사용자 정의 테마 CSS `/static/giscus/*.css` | `public, max-age=86400, s-maxage=31536000` | 이름이 고정돼 있어 브라우저에는 하루만 둔다 |
| redirect(307, 308), 404 | Next.js 기본값(cache하지 않음) | |

이미지는 브라우저에 1년 cache되므로 같은 파일 이름으로 내용을 바꾸면 이미 받은 방문자에게는 옛 그림이 보인다. 그림을 바꿀 때는 파일 이름을 바꾼다.

`public/` 파일의 `Cache-Control`은 `next.config.ts`의 `headers()`가 붙인다. 붙이지 않으면 Next.js는 `public, max-age=0`을 내고 `s-maxage`가 없어 edge에 남지 않는다. `headers()`가 symlink로 이은 `/static/images` 파일에도 걸리는 것은 Windows와 Linux 서버에서 확인했다 (3.1, 2026-11-29). (2026-11-29 추가. 이전 표에는 바탕 장면 그림, 로고, 플레이그라운드 엔진, giscus CSS 행이 없었다)

#### 4.9.4 서버가 꺼졌을 때 (NFR-5, FR-172)

SRS가 SDD에 넘긴 결정이다.

- edge에 cache가 남아 있는 주소는 200을 준다. `/`는 edge 규칙이 307을 준다. 서버가 필요한 것은 cache에 없는 주소뿐이고, 그 주소는 점검 화면 Worker가 503 점검 화면을 준다 (4.12). (2026-11-29 변경. 이전에는 Cloudflare의 오류 화면(1033)이 나간다고 적었다. Worker가 없거나 건너뛰어지면 지금도 그 화면이 나간다)
- 버티는 시간은 "다음 배포가 cache를 비울 때까지, edge가 그 주소를 보존하고 있는 한"이다. edge TTL은 1년이지만 Cloudflare는 보존을 보장하지 않는다. 그래서 숫자는 약속하지 않고 목표와 측정으로 둔다.
- 목표: 배포 직후 채운 사이트맵 주소에서 뽑은 표본 20개가, 서버 프로세스를 내린 지 24시간 뒤에도 전부 200이다. 측정 전이다 (12.2).
- 댓글(giscus), Compiler Explorer, 방문 분석은 서버와 무관하게 동작한다. 검색과 용어사전은 그 데이터 파일이 edge에 남아 있으면 동작한다.

#### 4.9.5 시퀀스

글 발행 (UC-9).

```mermaid
sequenceDiagram
  participant W as 글쓴이
  participant O as 운영자
  participant D as 배포 명령
  participant N as 새 Next.js 프로세스
  participant X as nginx
  participant E as Cloudflare
  W->>W: 콘텐츠 폴더에 mdx와 이미지를 넣는다
  O->>D: deploy
  D->>D: git pull, 코드 사본, npm ci
  D->>D: 콘텐츠 검사
  alt 검사나 빌드 실패
    D-->>O: 파일 이름과 오류, 0이 아닌 코드. 사이트는 그대로
  else 성공
    D->>N: 쉬는 색으로 띄움
    D->>N: 상태 확인 요청
    N-->>D: 200
    D->>X: 활성 포트 바꾸고 reload
    D->>E: cache 전부 비우기
    D->>E: 사이트맵 주소를 한 번씩 요청
    D-->>O: 끝, 반영된 글 수
  end
```

#### 4.9.6 노드 (FR-238 ~ FR-241, NFR-36 ~ NFR-38, DR-16)

2026-11-29 추가. 3.4에서 요청이 한 노드로만 가는 것을 확인했다. 그래서 추가 노드는 부하를 나누지 않고, 기본 노드의 `cloudflared`가 끊겼을 때 요청을 넘겨받는 장애 대비 노드다 (12.1). (2026-11-29 변경. 처음에는 "스파이크로 확인하기 전이다 (3.4)"라고 적고, 노트북 서버의 하드웨어 자원(CPU, 메모리, 디스크)이 모자랄 때 붙이는 노드라고 적었다) 노드는 Google Cloud VM이다 (SPMP 8.1). VM을 만들고 접속을 여는 일은 서버 구축 작업이 맡는다.

- 평소 노드는 노트북 서버 하나다. 이것을 기본 노드라 부른다. 빌드와 배포 명령은 언제나 기본 노드에서 돈다.
- 추가 노드는 기본 노드와 같은 배치를 갖는다: `releases/`, `current`, 환경 변수 파일, systemd unit, nginx, `cloudflared`. 레포 clone은 없다. 콘텐츠 폴더는 `images/`만 있고, 기본 노드의 `<CONTENT_DIR>/images`와 같은 경로에 둔다. release의 `public/static/images` symlink가 그 절대 경로를 가리키기 때문이다.
- 추가 노드의 `cloudflared`는 기본 노드와 같은 Tunnel에 붙는다. Cloudflare는 한 Tunnel에 붙은 `cloudflared` 여럿 중 한 곳으로 요청을 보낸다. public hostname 설정은 그대로다.
- 요청을 받던 노드의 `cloudflared`가 끊기면 다른 노드의 `cloudflared`로 요청이 간다 (NFR-38). 3.4에서 `cloudflared`에 SIGTERM을 보내는 동안 1초 간격 요청 70건이 하나도 실패하지 않았고 3초 뒤부터 다른 노드가 답했다. 진행 중이던 8초짜리 요청은 멈추는 노드에서 끝났다. 이 일을 하려고 두는 노드라서 따로 설정하는 것은 없다. (2026-11-29 추가)
- 노드 목록은 기본 노드의 `<배포 루트>/nodes` 파일이다. 한 줄에 추가 노드의 SSH 접속 이름 하나다. 레포에 없다 (NFR-11).
- 기본 노드는 추가 노드에 SSH로 닿는다. 그 경로와 키는 서버 구축 작업이 만든다.

노드 목록이 비어 있지 않으면 배포 명령(4.9.2)의 순서가 이렇게 바뀐다 (FR-238).

| 4.9.2의 순서 | 달라지는 것 |
| --- | --- |
| 4 뒤 | 4a. 추가 노드마다 새 release 디렉터리(`node_modules` 제외)와 콘텐츠 폴더의 `images/`를 `rsync`로 보내고, 그 노드에서 `npm ci --omit=dev`를 돌린다. 실패하면 모든 노드에서 그 release 폴더를 지우고 끝낸다 |
| 5, 6 | 모든 노드에서 쉬는 색을 새 release로 띄우고 상태 확인을 한다. 한 노드라도 실패하면 모든 노드의 새 프로세스를 내리고 끝낸다. 어느 노드도 전환하지 않는다 |
| 7 ~ 9 | 추가 노드부터 하나씩 전환하고 기본 노드를 마지막에 전환한다. 도중에 실패하면 이미 전환한 노드를 되돌린다 |
| 10, 11 | 한 번만 한다 |
| 12 | 모든 노드에서 release를 최근 3개만 남긴다 |
| 끝 | 모든 노드의 `current`가 같은 release인지 본다. 다르면 0이 아닌 코드로 끝난다 (NFR-37) |

`deploy rollback`도 같은 표를 따른다. 직전 release로 모든 노드에서 5 ~ 9단계를 돌고, 한 노드라도 그 release 폴더가 없으면 시작하지 않는다.

`deploy node add`, `deploy node remove`는 배포와 같은 lock 파일(4.9.2의 1단계)을 잡는다. 배포와 노드 명령이 동시에 돌지 않는다.

7 ~ 9단계 사이 몇 초 동안은 노드마다 다른 release가 나간다. 새 release에 옛 chunk를 복사해 두었으므로(4단계) 그 사이 옛 HTML이 부르는 chunk가 404가 되지 않는다.

| 명령 | 순서 |
| --- | --- |
| `deploy node add <이름>` (FR-239) | 1. lock을 잡고, SSH로 닿는지, 배치와 Node.js 버전이 맞는지 본다. 2. `current` release와 `images/`를 보내고 `npm ci --omit=dev`. 3. 프로세스를 띄우고 그 노드에 직접 상태 확인. 4. 노드 목록에 이름을 더한다. 5. 그 노드의 `cloudflared`를 띄운다. 이때부터 요청을 받는다. 5가 실패하면 목록에서 이름을 다시 뺀다. 목록에 먼저 넣는 이유는, 요청을 받는 노드가 목록에 없는 순간이 생기면 다음 배포가 그 노드를 빼고 돌아 옛 release가 나가기 때문이다 (NFR-37). 4까지는 요청을 받기 전이라 실패해도 방문자가 보는 것은 바뀌지 않는다 |
| `deploy node remove <이름>` (FR-240) | 1. lock을 잡는다. 2. 그 노드의 `cloudflared`에 SIGTERM을 보내 멈춘다. `cloudflared`는 SIGTERM을 받으면 진행 중이던 요청을 끝까지 처리한다 (3.4). (2026-11-29 추가. SIGTERM과 3.4) 3. `cloudflared` 프로세스가 끝난 것을 확인한 뒤 Next.js 프로세스와 nginx를 내린다. 시간으로 기다리지 않는다. `cloudflared`의 종료 유예 시간과 같은 값을 기다리면 순서가 뒤집힐 수 있다. 4. 노드 목록에서 이름을 뺀다 |
| `deploy status` (FR-241) | 기본 노드와 목록의 노드마다 이름, `current`가 가리키는 release 이름, 프로세스 상태(`active`, `failed`, `unreachable`)를 한 줄씩 찍는다. FR-239와 NFR-37의 "release 이름이 같다"는 이 출력으로 본다 |

한계와 아직 모르는 것.

- 3.4에서 요청이 두 노드로 나뉘지 않고 한 노드로만 갔다(1,000건 중 1,000건). 그래서 이 구조는 자원 부족을 덜지 못하고 부하 분산은 쓰지 않는다 (12.1). (2026-11-29 변경. 이전에는 "Cloudflare가 `cloudflared` 여럿 사이에 요청을 어떻게 나누는지는 3.4에서 본다"라고 적고, 한 노드로 몰리면 자원 부족을 덜 수 없다고 적었다)
- 기본 노드가 꺼지거나 그 `cloudflared`가 끊기면 추가 노드가 요청을 이어 받는다. 이것이 목표다 (NFR-38). 이어 받는 동안 배포는 할 수 없다. 배포 명령은 기본 노드에서 돌기 때문이다. (2026-11-29 변경. 이전에는 "failover처럼 보이지만 목표가 아니다"라고 적었다)
- 이어 받는 데 걸리는 시간은 3.4에서 3초였다. NFR-38의 5초는 그 값에 여유를 둔 잠정값이다. 측정은 STP 8절의 리허설이 한다. (2026-11-29 추가)
- 언제 붙이는지는 운영자가 정한다. 시험용 VM은 Google Cloud 무료 체험 기간(2027-02-27까지) 동안 띄워 둔다 (SPMP 8.1, 12.1). (2026-11-29 변경. 이전에는 "CPU, 메모리, 디스크 사용률을 보고 정하고 추가 노드는 늘 켜 두지 않는다"라고 적었다)
