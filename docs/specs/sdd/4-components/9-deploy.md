### 4.9 빌드와 edge (FR-141, FR-172, FR-272 ~ FR-284, FR-287)

(2026-11-30 변경. 이전 제목은 "배포와 edge (FR-141, FR-172, FR-238 ~ FR-241)"였다. 노트북 서버의 배포 명령, blue/green 전환, 노드 명령을 container image 빌드와 seren-infra cluster 배포로 바꿨다. 이전 내용은 2026-11-29 커밋 `301a0e7`의 이 파일에 있다)

| 항목 | 내용 |
| --- | --- |
| 책임 | 코드와 콘텐츠를 container image 하나로 빌드해 GHCR에 올리고, 실패하면 이전 image가 계속 나가게 한다. rollout 중에도 요청이 실패하지 않게 Pod와 옛 chunk를 다룬다. rollout 뒤 Cloudflare cache를 비우고 채운다. 블로그가 Cloudflare에 거는 규칙과 블로그가 seren-infra에 주는 contract 값을 정한다 |
| 제공 인터페이스 | `Dockerfile`, 빌드 Job(CronJob `blog-build`와 `blog-build-poll`의 Job 틀), 운영자 명령 `deploy/build.sh`, cache 비우기 Job, workload contract 값(10절, seren-infra `projects/kibotos-blog/values.yaml`), edge 규칙 목록 `deploy/cloudflare.yaml`. FR-141, FR-172, FR-272 ~ FR-284, FR-287, NFR-4 ~ NFR-8, NFR-27, NFR-39 ~ NFR-43, NFR-45 (2026-11-30 추가). 사용사례: UC-9, UC-10 |
| 의존 | 콘텐츠 파이프라인(검사, 빌드), 주소와 검색 색인(redirect 규칙, 응답 헤더). seren-infra: cluster와 노드, 방문자 경로(Tunnel, Gateway), GitOps(Argo CD, Image Updater), 콘텐츠 백업 |
| 구현 모듈 | 블로그 레포: `Dockerfile`, `deploy/tools.Dockerfile`, `deploy/build/`(빌드 Job이 도는 script: `fetch.sh`, `build.sh`, `image.sh`, `push.sh`, `hold-lock.sh`, `common.sh`, `content-hash.mjs`, `code-sha.mjs`, `merge-static.mjs`, `image-labels.mjs`, `post-count.mjs`, `static-own.mjs`, `direct.mjs`. 2026-12-01 보강, PR #93. 2026-11-30 정정. `push.sh`를 더했다), `deploy/build.sh`, `deploy/purge-and-warm.mjs`, `deploy/cloudflare.yaml`, `scripts/check-contract.ts`, `scripts/check-edge.ts`. seren-infra 레포 `projects/kibotos-blog/`: `values.yaml`, `manifests/`(Deployment, PDB, CronJob 둘, cache 비우기 Job, ServiceAccount와 Role, PVC, ConfigMap, SOPS Secret). 그 manifest의 내용은 이 절이 정하고 파일은 seren-infra 레포에 둔다(Argo CD가 그 레포만 읽는다) |

절차의 세부(설치, 계정 작업, 복구 연습)는 SIP와 SMP가 맡는다. 노드를 붙이고 빼는 절차, Gateway가 backend 없을 때 내는 응답 코드, Argo CD와 Image Updater의 동작은 seren-infra SDD가 정한다. 이 절은 블로그 쪽의 구조와 순서와 값을 정한다.

#### 4.9.1 구성

```
운영자 명령(deploy/build.sh) ─┐
main 새 커밋(blog-build-poll) ─┴─> 빌드 Job (콘텐츠 노드) ──push──> GHCR ──> Image Updater(seren-infra)
                                    │ 콘텐츠 PVC (읽기 전용)                    │ tag를 seren-infra main에 커밋
                                    │ 공유 카드 cache PVC                        v
                                    └ 직전 image 2개의 .next/static <── GHCR   Argo CD sync ──> 블로그 Deployment rollout
                                                                                                 │ PostSync
                                                                                                 v
                                                                                   cache 비우기 Job ──> Cloudflare API
```

- 블로그 Pod는 image 하나로 뜨고 상태를 갖지 않는다 (DR-16). 콘텐츠 폴더, 환경 변수 파일, release 디렉터리를 보지 않는다. 필요한 것은 전부 image 안에 있다 (FR-272).
- image 안의 구조: `/app/.next/`(빌드 결과와 옛 chunk), `/app/public/`(레포의 정적 파일, 빌드가 만든 데이터 파일과 공유 카드, 콘텐츠 폴더 `images/`를 복사한 `public/static/images/`), `/app/node_modules/`(`--omit=dev`), `/app/package.json`, `/app/next.config.ts`, `next.config.ts`가 import하는 `/app/src/redirects/legacy.ts`와 `/app/src/seo/headers.ts`(2026-11-30 추가. `next start`가 config를 다시 읽어 TypeScript로 import한 파일이 runtime에 있어야 한다. 함수 안에서 늦게 import하면 Next.js가 config를 읽은 뒤 TypeScript 읽기를 꺼서 `next build`가 깨진다. 두 파일은 아무것도 import하지 않고, `tests/deploy/config-imports.test.ts`가 그것과 허용 목록을 지킨다. Claude 결정(블로그 Lead, 2026-11-30)). 콘텐츠 폴더의 mdx 원본은 넣지 않는다. 빌드 결과에 본문이 다 들어 있고, `draft: true`인 글의 원본이 image로 새 나가지 않게 하려는 것이다. 실행은 `node` 사용자로 `next start -H 0.0.0.0 -p $PORT`다.
- base image는 Node.js 24 LTS의 Debian slim image이고 digest로 고정한다 (NFR-39). 버전을 올리는 것은 `Dockerfile`의 한 줄이다.
- image 하나가 응답 헤더, redirect, cache 헤더를 전부 정한다. Gateway와 `cloudflared`는 넘기기만 한다. 그래서 로컬과 CI의 `next start`가 cluster와 같은 응답을 낸다. (2026-11-30 변경. 이전에는 이 원칙을 nginx에 대해 적었다)
- 재부팅이나 노드 장애 뒤 Pod를 다시 띄우는 것은 Kubernetes가 한다. (2026-11-30 변경. 이전에는 systemd가 `current` release의 프로세스, nginx, `cloudflared`를 다시 띄운다고 적었다)

#### 4.9.2 빌드 Job (FR-141, FR-272 ~ FR-276, FR-282, NFR-6)

(2026-11-30 변경. 이전에는 "배포 명령 (FR-141, NFR-6, NFR-7)"이었고 lock, `git pull`, `npm ci`, 빌드, 쉬는 색 띄우기, 상태 확인, nginx 전환, cache 비우기와 채우기, release 정리의 12단계였다. lock은 Job 순서(3단계), 빌드는 4 ~ 5단계, 전환은 rollout(4.9.8), cache는 cache 비우기 Job(4.9.9), release 정리는 GHCR image 보존(4.9.10)으로 갔다)

- 경로: 둘이다. 운영자가 개발 기기에서 `deploy/build.sh`를 돌린다(콘텐츠를 반영할 때, FR-141). `blog-build-poll` CronJob이 5분마다 `main`의 커밋을 보고 마지막 빌드와 다르면 같은 Job을 돈다(코드를 합쳤을 때, FR-274). `deploy/build.sh`는 seren-infra의 운영 접근 경로로 `kubectl -n kibotos-blog-build create job --from=cronjob/blog-build blog-build-<시각>`을 만들고 그 Job의 log를 끝까지 따라가 Job의 종료 코드로 끝난다. `blog-build`는 `suspend: true`인 CronJob이라 스스로 돌지 않고 Job 틀로만 쓴다. (2026-11-30 정정. 이전에는 `kubectl -n kibotos-blog`였다. 빌드 Job은 namespace `kibotos-blog-build`에서 돈다. namespace `kibotos-blog`는 `restricted`로 남는다)
- 입력: 레포 `main`의 커밋(public 레포라 token 없이 받는다), 콘텐츠 PVC(읽기 전용), 공유 카드 cache PVC, ConfigMap `blog-build-env`(빌드 때 박히는 `NEXT_PUBLIC_*`와 `SITE_URL`), Secret `ghcr-push`, GHCR의 `latest-build` tag.
- 배치: Pod는 `nodeSelector: content=kibotos-blog`를 갖고 콘텐츠 PVC가 묶인 PersistentVolume의 node affinity도 같은 노드를 가리킨다. 콘텐츠 volume은 `readOnly: true`로 mount한다 (FR-282). `concurrencyPolicy: Forbid`, `backoffLimit: 0`(실패한 빌드를 같은 입력으로 다시 돌리지 않는다), `ttlSecondsAfterFinished: 604800`(log를 7일 본다).
- 처리: Pod 하나 안에서 아래 순서로 돈다. 1 ~ 6은 init container, 7은 main container다. 앞 단계가 실패하면 뒤 단계는 돌지 않는다. (2026-11-30 정정. 이전에는 1 ~ 5가 init container이고 6이 main container였다. push를 다음 container로 나누면서 6을 init container로 두고 7을 main container로 둔다)

| 순서 | container (image) | 하는 일 | 실패하면 |
| --- | --- | --- | --- |
| 1 | `fetch` (tools image) | `main`을 `git clone --filter=blob:none`(이력은 받고 파일 내용은 그 커밋 것만)으로 빈 작업 폴더(`emptyDir`)에 받는다. 코드 sha7은 `docs/`, `spikes/`, `*.md` 밖을 바꾼 마지막 커밋의 앞 7자다. 그 커밋으로 checkout한다. 문서만 바뀐 커밋으로는 tag가 바뀌지 않아 cache를 비우지 않는다 (11.1) | 0이 아닌 코드. 사이트는 그대로다 |
| 2 | `fetch` | 콘텐츠 hash7을 만든다: `content-hash.mjs`가 콘텐츠 폴더의 파일을 상대 경로 순으로 정렬해 "경로, 파일 내용의 SHA-256"을 한 줄씩 적은 목록의 SHA-256을 내고 그 앞 7자를 쓴다. tag = `<코드 sha7>-<콘텐츠 hash7>` (FR-273) | 같음 |
| 3 | `fetch` (`hold-lock` sidecar) | 공유 카드 cache PVC의 같은 파일에 `flock`을 걸어(`hold-lock.sh`, `BUILD_LOCK=wait`), 그 파일을 잡고 있는 빌드 Pod가 끝날 때까지 기다린다 (FR-275. 2026-12-01 보강, PR #93. 2026-11-30 변경. 이전에는 label `app.kubernetes.io/name=blog-build`인 앞 Job을 10초 간격으로 물었다) 그다음 tag가 GHCR에 이미 있으면 "바뀐 것 없음"을 찍고 남은 단계를 건너뛰고 0으로 끝난다. poll로 시작했고 코드 sha7이 `latest-build`의 `org.kibotos.code-sha` label과 같아도 건너뛴다 | 같음 |
| 4 | `build` (base image와 같은 Node.js 24 image) | `npm ci`. 그다음 `CONTENT_DIR`, `OG_CACHE_DIR`, `blog-build-env`를 주고 `npm run build`(콘텐츠 검사 → 이미지 복사 → 정적 데이터 파일 → `next build`, 4.7.1). 빌드가 끝나면 이 빌드가 만든 `.next/static` 파일 목록을 `.next/static-own.txt`로 남기고 `npm prune --omit=dev` | 0이 아닌 코드. image를 push하지 않으므로 이전 image가 계속 나간다 (NFR-6). 콘텐츠 검사의 오류 목록이 Job log에 남는다 |
| 5 | `build` | 직전 image 두 개를 정한다: `latest-build` tag가 가리키는 image가 첫째이고, 그 image의 `org.kibotos.prev` label이 둘째다. 없으면 비운다 (첫 빌드) | 같음 |
| 6 | `image` (BuildKit rootless) | `Dockerfile`로 image를 만든다. 4의 결과를 복사하고, 5의 두 image에서 각자의 `static-own.txt`에 적힌 `.next/static` 파일을 덮어쓰지 않고 복사한다(`merge-static.mjs`, FR-276). label `org.kibotos.code-sha`, `org.kibotos.content-hash`, `org.kibotos.prev`(5의 첫째 tag)를 붙인다. 만든 image를 작업 폴더에 OCI tar로 남긴다. GHCR에 push하지 않고 Secret `ghcr-push`를 받지 않는다. seccomp는 `Unconfined`이고 AppArmor profile은 `Localhost` `rootlesskit`이다. 이 예외는 namespace `kibotos-blog-build`의 이 container뿐이다 (9.4, 12.1) | 0이 아닌 코드. push하지 않으므로 4와 같다 |
| 7 | `push` | 6이 남긴 OCI tar를 tag와 `latest-build` 둘로 GHCR에 push한다. Secret `ghcr-push`(범위 `write:packages`만)는 이 container에만 mount한다. 이 container는 `restricted`이고 seccomp와 AppArmor 예외가 없다 | 0이 아닌 코드. tag push 전 실패면 4와 같다. tag push 뒤 `latest-build` push만 실패하면 다음 빌드가 옛 chunk를 한 단계 덜 넣는다. Job log에 경고가 남는다 |

- 응답: Job log에 단계마다 한 줄, 끝에 tag, 걸린 시간, 반영된 글 수를 찍는다. 성공하면 Job이 `Complete`다. 사이트에 나가는 것은 그 뒤 Image Updater가 새 tag를 보고 Argo CD가 rollout을 끝낸 다음이다 (4.9.8). `deploy/build.sh`는 Job이 끝난 뒤 Argo CD의 블로그 Application이 새 tag로 `Healthy`가 될 때까지 기다리고 그 시간을 찍는다. 기다리는 한도는 Job이 `Complete`가 된 때부터 15분이다. 넘으면 그때의 Application sync·health 상태와 블로그 Deployment의 image tag를 찍고 0이 아닌 코드로 끝난다. 사이트는 그대로다: readiness가 실패해 rollout이 멈추면 `maxUnavailable: 0`이라 옛 Pod가 계속 받는다(4.9.8). 한도는 Image Updater가 새 tag를 보는 주기, Argo CD sync, image pull, readiness를 더한 값에 여유를 둔 추정이고 잰 값이 아니다. 첫 rollout에서 걸린 시간을 재고 다시 정한다 (12.2). 빌드 Job 자체(log 따라가기)에는 한도를 두지 않는다. Job이 끝나지 않는 경우는 빌드가 도는 중이라 끊으면 결과를 모른다. (2026-11-30 추가. 이전에는 한도가 없어 rollout이 멈추면 명령이 끝나지 않을 수 있었다. Claude Opus 5.5 결정, 개발자 위임)
- 오류: 표의 "실패하면" 열. 7단계의 tag push 전에 실패하면 방문자가 보는 것은 아무것도 바뀌지 않는다. (2026-11-30 정정. 이전에는 "6단계의 tag push 전"이었다. push는 7단계다)
- 코드만 바뀐 빌드와 콘텐츠만 바뀐 빌드가 같은 Job이다. 콘텐츠가 바뀌면 운영자가 `deploy/build.sh`를 돌려야 사이트에 나간다. 콘텐츠 폴더를 감시해 자동으로 돌리지 않는다 (12.1). 코드 커밋으로 시작한 빌드도 그 순간의 콘텐츠 폴더를 같이 넣는다. 그래서 쓰는 중인 글은 `draft: true`로 둔다.
- 빌드 Job이 받는 env와 Secret은 10절 표에 있는 것뿐이다 (FR-281). GHCR push token은 빌드 Job의 `push` container에만 mount되고 `image` container에는 없다. image layer에 들어가지 않는다 (NFR-42). (2026-11-30 정정. 이전에는 `image` container에만 mount된다고 적었다. seren-infra PR #66 뒤 인프라 Lead 확인)
- 같은 Dockerfile을 CI가 fixture 콘텐츠로 push 없이 빌드해 본다(STP 7). CI에는 여전히 시크릿이 없다.

#### 4.9.3 Cloudflare edge 설정 (NFR-4, NFR-5, NFR-8, NFR-43, NFR-45, FR-172, FR-287)

값은 `deploy/cloudflare.yaml`에 적고 SIP가 적용 절차를 맡는다. Cache Rule, Single Redirect 두 개는 시험용 hostname에서 같은 값으로 돌려 봤다 (3.2). (2026-11-29 변경. 이전에는 3.2에서 확인 전인 항목은 돌려 본 뒤 확정한다고 적었다) (2026-11-30 변경. 이전에는 값 파일이 `deploy/cloudflare.md`였고 Tunnel ingress, WAF 규칙, Worker route 행이 이 표에 있었다. Tunnel ingress와 Worker route는 seren-infra로 옮겼고(NFR-9와 함께), WAF 규칙은 대비 hostname이 없어져 뺐다. Always Use HTTPS와 Browser Cache TTL은 zone 설정이라 아래 필수 값 표로 옮겼다) `deploy/cloudflare.yaml`은 사람이 읽는 목록이자 `scripts/check-edge.ts`가 Cloudflare API로 받은 블로그 hostname의 규칙과 대조하는 원본이다 (FR-287). 대조는 zone 읽기 권한 token이 필요해 CI가 아니라 운영자가 돌린다.

| 설정 | 값 | 요구사항 |
| --- | --- | --- |
| Cache Rule | hostname이 `kibotos.dev`인 요청 전부: Eligible for cache. Edge TTL은 origin의 `Cache-Control`을 따르고, 헤더가 없으면 cache하지 않는다. (2026-11-30 변경. 이전에는 추가 노드를 붙이면 hostname 조건에 대비 hostname을 더한다고 적었다) | NFR-5 |
| Cache Rule (시험용 hostname) (2026-11-30 추가) | 위 Cache Rule에서 hostname 조건만 시험용 hostname으로 바꾼 같은 규칙이다. 전환 전 확인(SIP 2.5의 1)에서 edge cache가 운영과 같게 돌게 하려는 것이다. 시험용 hostname은 public 레포에 적지 않으므로 `deploy/cloudflare.yaml`에는 `kibotos.dev` 규칙만 있고, `scripts/check-edge.ts`는 시험용 hostname의 규칙을 hostname 조건을 뺀 나머지로 대조한다. 전환 뒤 시험용 hostname과 같이 지운다 | NFR-5 |
| Response Header Transform Rule (2026-11-29 추가) | hostname이 시험용 hostname이면 `X-Robots-Tag: noindex`를 더한다. 전환 뒤 시험용 hostname과 같이 지운다 | NFR-28과 같은 이유(색인 대상이 아닌 host) |
| Single Redirect 1 | path가 `/`이고 `Accept-Language`에 한국어가 있으면 `/kr/`로 307 | FR-129, FR-172 |
| Single Redirect 2 | path가 `/`이면(1에 안 걸린 나머지) `/en/`으로 307 | FR-129, FR-172 |
| Web Analytics | 사이트 등록. 자동 주입은 끔 | FR-175 |

zone 설정은 seren-infra가 기본값을 갖고 대조한다. 블로그는 아래 값을 contract의 필수 값으로 준다. seren-infra 기본값과 지금은 같다. 둘이 부딪치면 seren-infra 레포에서 다시 정한다 (2026-11-30 추가, Claude Opus 5.5 결정, 개발자 위임). (2026-11-30 같은 날 변경. 표 끝의 세 줄(NFR-45)을 더했다. 앞 문장의 "seren-infra 기본값과 같다"는 처음 넷에 대한 것이고, 세 줄이 seren-infra 기본값과 같은지는 확인하지 않았다. 다르면 seren-infra 레포에서 기본값을 맞춘다)

| zone 설정 | 블로그가 요구하는 값 | 이유 | 요구사항 |
| --- | --- | --- | --- |
| Always Use HTTPS | 켬 | HTTP 요청을 edge가 HTTPS로 올린다 | NFR-8, NFR-43 |
| Browser Cache TTL | Respect Existing Headers | 기본값이면 edge가 `max-age`가 없는 응답에 `max-age=14400`을 붙인다(3.2에서 잰 값). 그러면 브라우저가 옛 HTML과 데이터 파일을 4시간 쓴다 | NFR-5, NFR-43, 8절 |
| Bot Fight Mode | 끔 | 켜면 edge가 응답에 `__cf_bm` 쿠키를 붙인다 | NFR-13, NFR-43 |
| Email Obfuscation | 끔 | 켜면 edge가 HTML을 고치고 script를 넣어 CSP와 어긋난다 | NFR-10, NFR-43 |
| Rocket Loader (2026-11-30 추가) | 끔 | 켜면 edge가 HTML의 `<script>`를 다른 type으로 바꾸고 불러오는 script를 넣는다. CSP의 `script-src`에 없는 출처라 막히고, Next.js의 hydration 순서가 바뀐다 | NFR-10, NFR-45 |
| Automatic HTTPS Rewrites (2026-11-30 추가) | 끔 | 켜면 edge가 HTML 안의 `http://` 링크를 고친다. 블로그 HTML은 처음부터 HTTPS 주소만 내므로 얻는 것이 없고, edge가 본문을 고치지 않는다는 원칙만 깨진다 | NFR-45 |
| 관리형 robots.txt (2026-11-30 추가) | 끔 | 켜면 edge가 origin의 `robots.txt` 앞에 Cloudflare가 정한 줄을 붙인다. `robots.txt`는 빌드가 만든 파일이 그대로 나가야 한다 | FR-125, NFR-45 |

뒤의 세 줄은 응답 본문(HTML, script, `robots.txt`)을 edge가 고치는 기능이다. image가 응답을 정하고 앞단은 넘기기만 한다는 4.9.1의 원칙을 edge의 본문 처리에도 지키는 값이다 (2026-11-30 추가, NFR-45, Claude Opus 5.5 결정, 개발자 위임. 블로그 Lead). 이전 zone 대조 목록에 같이 있던 AI 봇 차단은 본문을 고치지 않고 봇 요청만 막으므로 필수 값에 넣지 않는다. AI 봇 차단만은 SIP 3.3의 5가 대조할 때 같이 보고 켜져 있으면 개발자에게 알린다. 표의 일곱 값은 다르면 대조가 실패한다.

origin이 붙이는 `Cache-Control`은 다음과 같다. edge가 이 값을 따른다.

| 응답 | `Cache-Control` | 근거 |
| --- | --- | --- |
| prerender된 HTML과 RSC payload | `s-maxage=31536000` (Next.js 기본값, 3.1) | rollout 뒤 전부 비우므로 길게 둔다 |
| `/data/**`, 피드, `sitemap.xml`, `robots.txt`, `ads.txt` | `public, max-age=0, s-maxage=31536000` | edge에는 남기고 브라우저는 매번 확인한다 |
| `/_next/static/**` | `public, max-age=31536000, immutable` (Next.js 기본값) | 파일 이름에 hash가 있다 |
| 그림 전부: `/static/images/**`, 바탕 장면 그림, 로고, 커서, favicon, 공용 OG 그림, 글마다 공유 카드 `/og/**` (2026-11-29 추가) | `public, max-age=31536000, immutable` | NFR-4. 바꿀 때는 파일 이름을 바꾼다 |
| 글꼴 | `public, max-age=31536000, immutable` | NFR-4. 파일 이름에 버전을 넣는다(`galmuri11-2.40.3-400.woff2`) |
| 플레이그라운드 엔진 `/static/playground/<엔진>-<버전>/**` (sql.js, Pyodide) | `public, max-age=31536000, immutable` | 폴더 이름에 버전이 있다. origin이 응답하지 못해도 edge에 남는다 |
| giscus 사용자 정의 테마 CSS `/static/giscus/*.css` | `public, max-age=86400, s-maxage=31536000` (`Access-Control-Allow-Origin: *` 함께 붙임, 2026-12-01 추가, PR #105) | 이름이 고정돼 있어 브라우저에는 하루만 두고, `giscus.app` iframe에서 읽을 수 있게 CORS를 연다 |
| `/healthz.txt` (2026-11-30 추가) | `no-store` | seren-infra의 cluster 밖 확인(uptime check)이 edge cache가 아니라 블로그 Pod의 응답을 보게 한다 (10절 `uptimeCheck.path`) |
| redirect(307, 308), 404 | Next.js 기본값(cache하지 않음) | |

이미지는 브라우저에 1년 cache되므로 같은 파일 이름으로 내용을 바꾸면 이미 받은 방문자에게는 옛 그림이 보인다. 그림을 바꿀 때는 파일 이름을 바꾼다.

`public/` 파일의 `Cache-Control`은 `next.config.ts`의 `headers()`가 붙인다. 붙이지 않으면 Next.js는 `public, max-age=0`을 내고 `s-maxage`가 없어 edge에 남지 않는다. (2026-11-29 추가. 이전 표에는 바탕 장면 그림, 로고, 플레이그라운드 엔진, giscus CSS 행이 없었다) (2026-11-30 변경. 이전에는 "`headers()`가 symlink로 이은 `/static/images` 파일에도 걸리는 것은 Windows와 Linux 서버에서 확인했다"고 적었다. image 안에서는 `public/static/images`가 복사한 실제 파일이라 symlink를 따라가는지는 더 따질 일이 아니다. 로컬 개발은 여전히 symlink(Windows는 junction)를 쓰고, 그 경우는 3.1에서 확인했다)

#### 4.9.4 origin이 응답하지 못할 때 (NFR-5, FR-172)

(2026-11-30 변경. 이전 제목은 "서버가 꺼졌을 때"였다) SRS가 SDD에 넘긴 결정이다. origin이 응답하지 못하는 경우는 블로그 Pod가 전부 내려갔을 때, cluster나 Gateway가 요청을 넘기지 못할 때, Tunnel이 끊겼을 때다.

- edge에 cache가 남아 있는 주소는 200을 준다. `/`는 edge 규칙이 307을 준다. origin이 필요한 것은 cache에 없는 주소뿐이고, 그 주소는 점검 Worker가 503 점검 화면을 준다 (4.12). (2026-11-29 변경. 이전에는 Cloudflare의 오류 화면(1033)이 나간다고 적었다. Worker가 없거나 건너뛰어지면 지금도 그 화면이 나간다)
- 버티는 시간은 "다음 rollout 뒤 cache를 비울 때까지, edge가 그 주소를 보존하고 있는 한"이다. edge TTL은 1년이지만 Cloudflare는 보존을 보장하지 않는다. 그래서 숫자는 약속하지 않고 목표와 측정으로 둔다.
- 목표: cache 채우기로 받은 사이트맵 주소에서 뽑은 표본 20개가, 블로그 Deployment의 replica를 0으로 둔 지 24시간 뒤에도 전부 200이다. 측정 전이다 (12.2). (2026-11-30 변경. 이전에는 "서버 프로세스를 내린 지 24시간 뒤"였다)
- 댓글(giscus), Compiler Explorer, 방문 분석은 origin과 무관하게 동작한다. 검색과 용어사전은 그 데이터 파일이 edge에 남아 있으면 동작한다.

#### 4.9.5 시퀀스

글 발행 (UC-9). (2026-11-30 변경. 이전에는 배포 명령, 새 Next.js 프로세스, nginx가 참여했다)

```mermaid
sequenceDiagram
  participant W as 글쓴이
  participant O as 운영자
  participant J as 빌드 Job
  participant G as GHCR
  participant A as Argo CD (seren-infra)
  participant P as 블로그 Pod
  participant C as cache 비우기 Job
  participant E as Cloudflare
  W->>W: 콘텐츠 폴더에 mdx와 이미지를 넣는다
  O->>J: deploy/build.sh
  J->>J: clone, 콘텐츠 hash, 앞 Job 기다리기
  J->>J: npm run build (콘텐츠 검사 먼저)
  alt 검사나 빌드 실패
    J-->>O: 파일 이름과 오류, Job Failed. 사이트는 그대로
  else 성공
    J->>G: 직전 image 둘의 .next/static 받기
    J->>G: push tag, latest-build
    G-->>A: Image Updater가 새 tag를 커밋, sync
    A->>P: rolling update (새 Pod Ready 뒤 옛 Pod 내림)
    A->>C: PostSync
    C->>E: cache 전부 비우기
    C->>E: 사이트맵 주소를 한 번씩 요청
    A-->>O: Application Healthy (deploy/build.sh가 기다림)
  end
```

#### 4.9.6 노드

(삭제, 2026-11-30, 노드·release 구조가 없어졌다. 노드 관리는 Kubernetes와 seren-infra가 한다) 이전에는 장애 대비 노드(Google Cloud VM)를 붙이고 빼는 명령(`deploy node add`, `deploy node remove`, `--force`, `deploy status`), 노드마다 Tunnel과 대비 hostname, 노드가 있을 때의 배포 순서를 적었다 (FR-238 ~ FR-241, NFR-36 ~ NFR-38. 전부 SRS에서 삭제). 같은 image를 모든 replica가 내는 것은 DR-16이, Pod나 노드 하나가 빠지는 경우는 NFR-40, NFR-41이 맡는다 (4.9.8).

#### 4.9.7 콘텐츠 백업 (NFR-27, FR-284)

2026-11-29 추가. (2026-11-30 변경. 이전에는 기본 노드의 systemd timer, `deploy/backup.sh`, rclone 옵션, `backup-last-success` 파일, Drive OAuth client까지 이 절이 정했다. 실행, rclone 설정 Secret, OAuth client, 마지막 성공 시각 metric과 alert는 seren-infra 콘텐츠 백업 부품으로 옮겼다. 블로그 몫은 아래 둘이다) (Claude Opus 5.5 결정, 개발자 위임)

- 대상: 콘텐츠 폴더 전체(2.2의 구조). 하루 한 번 이상 Google Drive로 보낸다 (NFR-27). 대상 경로는 contract `backup.path`로 준다(10절).
- 동기화 전 검사 규칙 (FR-284): 아래가 모두 참일 때만 동기화한다. 하나라도 거짓이면 동기화하지 않고 0이 아닌 코드로 끝난다. 폴더가 비거나 mount가 빠진 채로 `sync`가 돌면 Drive 쪽 사본까지 지워지기 때문이다.
  1. 콘텐츠 폴더가 있다.
  2. `category-tree.json`이 있다.
  3. 폴더 전체의 `.mdx` 파일 수가 직전 성공 때 센 수의 절반 이상이다. 직전 성공 기록이 없으면(첫 백업) 이 조건은 참이다.
- 검사 script의 구현, 직전 성공 수를 어디에 두는지, 동기화 방식(`--backup-dir`, `--max-delete`), 주기, 멈춘 백업 alert는 seren-infra가 정한다. 그 레포의 검사 script가 위 규칙과 같은지는 STP가 fixture 폴더로 본다.
- 일부러 `.mdx`를 절반 넘게 지울 때(글 폴더 정리 등)는 운영자가 seren-infra의 절차로 그날만 검사를 건너뛴다.
- 이전 설계에 있던 "배포 출력에 마지막 백업 시각"은 없어졌다. 멈춘 백업은 seren-infra monitoring의 alert가 알린다 (NFR-27의 측정).

#### 4.9.8 rollout과 옛 chunk (NFR-7, NFR-40, NFR-41, FR-276, FR-279, FR-280)

2026-11-30 추가. 이전의 blue/green 전환(4.9.1, 4.9.2의 5 ~ 9단계)을 대신한다. 아래 값은 seren-infra `projects/kibotos-blog/manifests/`의 Deployment와 PDB에 적는다.

| 값 | 설정 | 요구사항 |
| --- | --- | --- |
| replica | 2 | NFR-40, NFR-41 |
| 업데이트 방식 | `RollingUpdate`, `maxUnavailable: 0`, `maxSurge: 1` (seren-infra contract) | NFR-7 |
| PodDisruptionBudget | `maxUnavailable: 1` (seren-infra contract). 노드를 비울 때 블로그 Pod를 한 번에 하나만 내린다 | NFR-41 |
| 퍼뜨리기 | `topologySpreadConstraints`: `kubernetes.io/hostname`, `maxSkew: 1`, `whenUnsatisfiable: ScheduleAnyway`. worker node가 하나인 동안은 같은 노드에 둘이 뜬다 | |
| container port | 3000 하나, Service port 80 → 3000 | FR-279 |
| readiness probe | `GET /kr/`(health URL), `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: 2`. prerender된 홈이 200이면 받을 준비가 된 것이다. 실패한 Pod는 Service endpoint에서 빠져 요청을 받지 않는다 | FR-280, NFR-40 (2026-11-30 변경. 이전에는 NFR-40이 SRS에서 협의 전이었다) |
| liveness probe | `GET /healthz.txt`, `periodSeconds: 20`, `failureThreshold: 3` | |
| 종료 | `preStop`에서 5초 기다린 뒤 SIGTERM. `terminationGracePeriodSeconds: 30`. Service endpoint에서 빠지는 것이 SIGTERM보다 먼저 퍼지게 하려는 것이다 | NFR-7, NFR-41 |
| requests, limits | CPU 100m, 메모리 256 MiB 요청, 메모리 512 MiB 한도. 추정값이다. 3.4에서 `next start` 하나가 뜬 VM 전체 메모리 사용이 527 MB였고 Pod 단위는 안 쟀다. 첫 rollout 뒤 실제 사용으로 고친다 (12.2) | seren-infra contract |
| 보안 | `runAsNonRoot`, `readOnlyRootFilesystem: true`, `/app/.next/cache`만 `emptyDir`. 권한 상승 없음 | NFR-42 |

- Pod 하나의 health URL이 실패하면 readiness probe가 그 Pod를 endpoint에서 빼고 남은 Pod가 받는다 (NFR-40) (2026-11-30 변경. 이전에는 NFR-40이 SRS에서 협의 전이었다. 개발자가 같은 날 동의했다). Pod 하나를 지우면 `preStop` 동안 endpoint에서 빠지고 남은 Pod가 받으며 Deployment가 새 Pod를 띄운다 (NFR-41). 노드를 비우는 drain은 PDB 때문에 블로그 Pod를 한 번에 하나만 내린다. drain 절차는 seren-infra가 정한다.
- 옛 chunk (FR-276): 새 image에는 직전 두 image가 직접 빌드한 `.next/static` 파일이 들어 있다(4.9.2의 6단계). `next start`는 `.next/static`에 있는 파일이면 그 빌드가 만든 것이 아니어도 `immutable` header로 준다 (3.1). 그래서 rollout 뒤 cache를 비우기 전까지 edge가 주는 옛 HTML과, 비운 뒤에도 옛 HTML을 띄워 둔 탭이 부르는 옛 chunk(`next/dynamic`으로 나눈 플레이그라운드 등)가 404가 되지 않는다. 직전 두 image가 직접 빌드한 파일만 복사하므로 파일 수는 빌드 세 개 분량에서 멈춘다. 빌드가 두 번 더 지난 뒤에도 띄워 둔 탭은 받기 실패 화면(SCR-12-03)이 뜨고, 다시 시도는 문서를 새로 받는다. (2026-11-29 추가로 4.9.2의 4단계와 옛 chunk 이유 문단에 있던 내용을 image 방식으로 옮겼다)
- rollout 동안 섞이는 경우: 옛 Pod와 새 Pod가 같이 받는 몇 초 동안, 새 Pod에서 새 HTML을 받은 브라우저가 새 chunk를 옛 Pod에 요청하면 옛 Pod에는 그 파일이 없어 404다. 옛 chunk 복사는 이 방향을 막지 못한다. 이 창은 새 Pod가 `Ready`가 된 뒤 옛 Pod가 endpoint에서 빠질 때까지이고, 그동안 cache에 없는 HTML을 새 Pod가 준 경우에만 생긴다. 걸린 탭은 SCR-12-03이 뜨고 다시 시도로 회복한다. 실제로 생기는지는 리허설에서 잰다 (12.2).

#### 4.9.9 cache 비우기와 채우기 (FR-277)

2026-11-30 추가. 이전 4.9.2의 10, 11단계를 옮겼다.

- 경로: Argo CD의 PostSync hook Job `blog-cache-purge`(`argocd.argoproj.io/hook: PostSync`, `hook-delete-policy: BeforeHookCreation`). PostSync는 sync가 끝나고 Application의 resource가 전부 `Healthy`일 때, 곧 rollout이 끝난 뒤 돈다.
- 입력: Secret `cloudflare-purge`(`CLOUDFLARE_API_TOKEN`), ConfigMap의 `CLOUDFLARE_ZONE_ID`, `SITE_URL`, `WARM_ORIGIN`.
- 처리: 1. Cloudflare API로 zone cache를 전부 비운다. 2. `WARM_ORIGIN`(없으면 `SITE_URL`)의 `sitemap.xml`에 있는 주소와 정적 데이터 파일(4.7.7 표)을 한 번씩 받아 edge cache를 채운다. 전환 전에는 `WARM_ORIGIN`을 시험용 hostname으로 둔다. `SITE_URL`로 보내면 전환 전에는 옛 블로그로 간다.
- 응답: 성공하면 0. Argo CD의 sync 결과에 hook 상태가 남는다.
- 오류: 1이 실패하면 0이 아닌 코드로 끝나고 Argo CD sync가 실패로 보인다. 사이트는 새 image로 돌고 edge에는 옛 응답이 남아 있다. 운영자가 Argo CD에서 다시 sync하면 hook이 다시 돈다. 2의 실패는 경고만 찍는다.
- PostSync는 image가 바뀌지 않은 sync(seren-infra의 values만 바뀐 경우)에도 돈다. 그때도 cache를 비우는데, 무료 플랜 전체 비우기 한도(분당 5회, 3.2)에 비해 sync가 드물어 그대로 둔다.

#### 4.9.10 되돌리기와 image 보존 (FR-278, NFR-6)

2026-11-30 추가. 이전의 `deploy rollback`과 "release를 최근 3개만 남긴다"를 대신한다.

- 되돌리기: 운영자가 seren-infra의 절차(Image Updater 커밋 되돌리기와 새 tag 막기)로 블로그 Deployment를 직전 image tag로 돌린다. rollout이 끝나면 PostSync가 cache를 비운다. 콘텐츠 폴더는 되돌리지 않는다. 그래서 마지막 빌드에서만 있던 글 주소는 cache를 비운 뒤 404다 (FR-278).
- 빌드 실패는 push가 없어 되돌릴 것이 없다 (NFR-6).
- GHCR 보존: 블로그 image는 지우지 않는다. 되돌릴 tag와 옛 chunk를 꺼낼 image가 GHCR에 남아 있어야 하기 때문이다. 용량 정리 기준은 SMP가 정한다.

#### 4.9.11 workload contract 대조 (FR-281)

2026-11-30 추가. `scripts/check-contract.ts`가 seren-infra 레포 `projects/kibotos-blog/`(public이라 token 없이 checkout한다)의 `values.yaml`과 `manifests/`에서 env 이름, Secret 이름과 key 이름을 모아 10절 표와 대조한다. 빠진 것과 남는 것이 0개여야 통과한다. 블로그 CI가 돈다. 10절 표를 고치는 PR은 seren-infra 쪽 PR과 짝을 이룬다.
