### 4.9 배포와 edge (FR-141, FR-172)

| 항목 | 내용 |
| --- | --- |
| 책임 | 콘텐츠와 코드의 변경을 명령 하나로 사이트에 반영한다. 실패하면 이전 빌드가 계속 나가게 하고, 반영 중에도 요청이 실패하지 않게 한다. Cloudflare edge의 cache와 redirect 규칙을 정한다 |
| 제공 인터페이스 | 서버 명령 `deploy`, `deploy rollback`. Cloudflare 설정 표. FR-141, FR-172, NFR-4 ~ NFR-9 |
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
| 4 | `npm run build` (콘텐츠 검사 → 이미지 연결 → 정적 데이터 파일 → `next build`) | release 폴더를 지우고 끝낸다. 이전 빌드가 계속 나간다 (NFR-6) |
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
- 코드만 바뀐 배포와 콘텐츠만 바뀐 배포가 같은 명령이다. 콘텐츠가 바뀌면 운영자가 이 명령을 돌려야 사이트에 나간다. 폴더를 감시해 자동으로 돌리지 않는다 (12.1).

#### 4.9.3 Cloudflare edge 설정 (NFR-4, NFR-5, NFR-8, NFR-9, FR-172)

값은 `deploy/cloudflare.md`에 적고 SIP가 적용 절차를 맡는다. 3.2에서 "확인 전"인 항목은 실제 계정에서 돌려 본 뒤 확정한다.

| 설정 | 값 | 요구사항 |
| --- | --- | --- |
| Tunnel public hostname | `kibotos.dev` → 서버 loopback의 nginx 포트 (HTTP) | NFR-9 |
| Always Use HTTPS | 켬 | NFR-8 |
| Cache Rule | hostname이 `kibotos.dev`인 요청 전부: Eligible for cache. Edge TTL은 서버의 `Cache-Control`을 따르고, 헤더가 없으면 cache하지 않는다 | NFR-5 |
| Single Redirect 1 | path가 `/`이고 `Accept-Language`에 한국어가 있으면 `/kr/`로 307 | FR-129, FR-172 |
| Single Redirect 2 | path가 `/`이면(1에 안 걸린 나머지) `/en/`으로 307 | FR-129, FR-172 |
| Web Analytics | 사이트 등록. 자동 주입은 끔 | FR-175 |

서버가 붙이는 `Cache-Control`은 다음과 같다. edge가 이 값을 따른다.

| 응답 | `Cache-Control` | 근거 |
| --- | --- | --- |
| prerender된 HTML과 RSC payload | `s-maxage=31536000` (Next.js 기본값, 3.1) | 배포 때 전부 비우므로 길게 둔다 |
| `/data/**`, 피드, `sitemap.xml`, `robots.txt`, `ads.txt` | `public, max-age=0, s-maxage=31536000` | edge에는 남기고 브라우저는 매번 확인한다 |
| `/_next/static/**` | `public, max-age=31536000, immutable` (Next.js 기본값) | 파일 이름에 hash가 있다 |
| 글꼴, `/static/images/**`, 아이콘, 커서 | `public, max-age=31536000, immutable` | NFR-4 |
| redirect(307, 308), 404 | Next.js 기본값(cache하지 않음) | |

이미지는 브라우저에 1년 cache되므로 같은 파일 이름으로 내용을 바꾸면 이미 받은 방문자에게는 옛 그림이 보인다. 그림을 바꿀 때는 파일 이름을 바꾼다.

#### 4.9.4 서버가 꺼졌을 때 (NFR-5, FR-172)

SRS가 SDD에 넘긴 결정이다.

- edge에 cache가 남아 있는 주소는 200을 준다. `/`는 edge 규칙이 307을 준다. 서버가 필요한 것은 cache에 없는 주소뿐이고, 그 주소는 Cloudflare의 오류 화면(1033)이 나간다.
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
