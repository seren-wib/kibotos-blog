## 10. 환경과 시크릿

이름과 어디 있는지만 적는다. 값은 어디에도 적지 않는다. 환경은 셋이다: 로컬(개발자 기기), CI(GitHub Actions), cluster(seren-infra cluster. 블로그 Pod와 cache 비우기 Job은 namespace `kibotos-blog`, 빌드 Job은 namespace `kibotos-blog-build`). (2026-11-30 변경. 이전에는 셋째가 서버(노트북 서버)였고 추가 노드가 서버 환경에 들었다) (2026-11-30 정정. 이전에는 빌드 Job도 블로그 namespace에 둔다고 적었다) cluster의 값은 seren-infra 레포 `projects/kibotos-blog/`에 있다: 설정은 ConfigMap, 시크릿은 SOPS Secret이다. 블로그 Pod와 빌드 Job이 받는 env와 Secret은 이 표에 있는 것뿐이고, `scripts/check-contract.ts`가 그 레포의 manifest와 대조한다 (FR-281, 4.9.11).

### 10.1 변수와 시크릿

| 이름 | 종류 | 설정 위치 | 환경 |
| --- | --- | --- | --- |
| `CONTENT_DIR` | 설정. 콘텐츠 폴더의 경로. 없으면 빌드가 실패한다 | 로컬과 CI는 `test:`로 시작하는 npm script만 `tests/fixtures/content`로 준다. `build`, `check:content`, `generate`는 넣지 않고 환경의 값을 쓴다 (4.7.1, STP 1.3). cluster는 빌드 Job manifest의 env로, 콘텐츠 PVC의 mount 경로 `/content`를 준다 (2026-11-29 변경. 이전에는 "로컬과 CI는 npm script가 `tests/fixtures/content`로 준다"고만 적어, `build`도 fixture를 기본값으로 갖는 것으로 읽혔다) (2026-11-30 변경. 이전에는 서버의 환경 변수 파일) | 로컬, CI, 빌드 Job |
| `SITE_URL` | 설정. canonical, 사이트맵, 피드의 절대 주소 앞부분 | 코드의 기본값이 `https://kibotos.dev`. 로컬 확인 때만 `.env.local`로 바꾼다. cache 비우기 Job은 ConfigMap `blog-purge-env`에서 받는다 | 로컬, CI, 빌드 Job, cache 비우기 Job |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | 공개 값. Cloudflare Web Analytics 사이트 token. 없으면 beacon을 넣지 않는다. 빌드 때 박힌다 | ConfigMap `blog-build-env`. 테스트는 가짜 값 (2026-11-30 변경. 이전에는 서버의 환경 변수 파일) | 빌드 Job |
| `NEXT_PUBLIC_GISCUS_REPO`, `NEXT_PUBLIC_GISCUS_REPO_ID`, `NEXT_PUBLIC_GISCUS_CATEGORY`, `NEXT_PUBLIC_GISCUS_CATEGORY_ID` | 공개 값. 옛 레포의 Discussions를 가리킨다 | `src/data/site.ts`의 상수. 환경마다 다르지 않아 환경 변수로 두지 않는다 | 전부 |
| `PORT` | 설정. 블로그 container가 HTTP를 받는 port. 값은 3000 하나다 (FR-279) | `Dockerfile`의 `ENV`. Service port 80이 이 port로 보낸다. contract 값 `route.port` (2026-11-30 변경. 이전에는 "Next.js 프로세스가 붙는 loopback 포트. blue와 green이 다르다", 설정 위치 systemd unit) | 블로그 Pod |
| `CLOUDFLARE_ZONE_ID` | 설정. cache를 비울 zone | ConfigMap `blog-purge-env` (2026-11-30 변경. 이전에는 서버의 환경 변수 파일) | cache 비우기 Job |
| `CLOUDFLARE_API_TOKEN` | 시크릿. 그 zone의 cache 비우기 권한만 가진 token | SOPS Secret `cloudflare-purge`, key `token` (2026-11-30 변경. 이전에는 서버의 환경 변수 파일, 권한 600) | cache 비우기 Job |
| GHCR push token (2026-11-30 추가) | 시크릿. 블로그 image package에 push하는 GitHub token. 범위 `write:packages`만 | SOPS Secret `ghcr-push`(type `kubernetes.io/dockerconfigjson`), key `.dockerconfigjson`. 빌드 Job의 `push` container에만 mount한다. `image` container에는 주지 않는다 (NFR-42, 4.9.2의 7단계) (2026-11-30 정정. 이전에는 `image` container에만 mount한다고 적었다) | 빌드 Job |
| `NEXT_PUBLIC_ADSENSE_CLIENT` (2026-11-29 추가) | 공개 값. AdSense 게시자 ID. 없으면 광고 단위와 광고 script를 넣지 않고 CSP에 AdSense 출처도 넣지 않는다 (FR-229) | ConfigMap `blog-build-env`. 사이트 승인 전에는 비워 둔다. 테스트는 가짜 값을 준 빌드와 뺀 빌드를 둘 다 돌린다 (2026-11-30 변경. 이전에는 서버의 환경 변수 파일) | 로컬, CI(가짜 값), 빌드 Job |
| `NEXT_PUBLIC_ADSENSE_SLOT_END` (2026-11-29 추가. 같은 날 변경. 이전에는 본문 안 단위의 `NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE`도 있었다) | 공개 값. 본문 끝 광고 단위 ID. 없으면 광고를 그리지 않는다 | ConfigMap `blog-build-env`. 테스트는 가짜 값 | 로컬, CI(가짜 값), 빌드 Job |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` (2026-11-29 추가) | 공개 값. GA4 측정 ID. 없으면 GA4 script를 넣지 않고 CSP에 GA4 출처도 넣지 않는다 (FR-265) | ConfigMap `blog-build-env`. 테스트는 가짜 값을 준 빌드와 뺀 빌드를 둘 다 돌린다 | 로컬, CI(가짜 값), 빌드 Job |
| `OG_CACHE_DIR` (2026-11-29 추가) | 설정. 공유 카드 이미지 cache 폴더. 없으면 레포의 `.cache/og/`(git에 넣지 않는다) | 빌드 Job manifest의 env로, PVC `blog-og-cache`의 mount 경로 `/og-cache`를 준다 (FR-283) (2026-11-30 변경. 이전에는 서버 배포 루트의 `og-cache/`) | 로컬, CI, 빌드 Job |
| `WARM_ORIGIN` (2026-11-29 추가) | 설정. cache 비우기 Job이 edge cache를 채울 때 요청을 보내는 주소. 없으면 `SITE_URL` (4.9.9) | ConfigMap `blog-purge-env`. 전환 전에는 시험용 hostname, 전환 뒤에는 지운다 (2026-11-30 변경. 이전에는 서버의 환경 변수 파일, 배포 11단계) | cache 비우기 Job |
| `BUILD_ONLY_IF_CODE_CHANGED` (2026-11-30 추가) | 설정. `1`이면 빌드 Job이 코드 sha7이 마지막 빌드와 같을 때 건너뛴다 (4.9.2의 3단계) | `blog-build-poll` CronJob의 env. `blog-build`에는 없다 | 빌드 Job |

(2026-11-30 뺌) 아래 행은 표에서 뺐다. Tunnel 자격 증명(기본 노드)은 seren-infra의 `cloudflared`로 옮겼다. rclone 설정과 `BACKUP_REMOTE`는 seren-infra 콘텐츠 백업으로 옮겼다 (4.9.7). Tunnel 자격 증명(추가 노드), 노드 SSH 키, `FALLBACK_ORIGINS`, `FALLBACK_KEY`는 장애 대비 노드와 함께 없어졌다. `CLOUDFLARE_ACCOUNT_ID`와 Worker 배포 token은 seren-infra 점검 Worker로 옮겼다.

### 10.2 workload contract 값 (2026-11-30 추가)

블로그가 seren-infra `projects/kibotos-blog/values.yaml`에 적는 값이다. 형식과 자리는 seren-infra SDD의 workload contract가 정한다. (Claude Opus 5.5 결정, 개발자 위임)

| 값 | 블로그 값 | 요구사항 |
| --- | --- | --- |
| container port (`route.port`) | 3000 | FR-279 |
| readiness probe 경로 | `/kr/` | FR-280 |
| liveness probe 경로 | `/healthz.txt` | |
| cluster 밖 확인 경로 (`uptimeCheck.path`) | `/healthz.txt` (`Cache-Control: no-store`, 4.9.3) | |
| requests, limits | CPU 100m, 메모리 256 MiB 요청, 메모리 512 MiB 한도 (추정, 4.9.8) | |
| image 이름, tag 규칙 (`image.name`, `image.tagPattern`) | `ghcr.io/seren-wib/kibotos-blog`, `<코드 sha7>-<콘텐츠 hash7>`. `latest-build`는 그 모양이 아니다. 블로그는 `^[0-9a-f]{7}-[0-9a-f]{7}$`로 `latest-build`가 맞지 않는 것을 보고, Image Updater가 그 tag를 고르지 않는다 (4.9.2, 12.1). 빌드 Job의 환경 변수 `IMAGE`는 태그 없는 `ghcr.io/seren-wib/kibotos-blog`이고, `push.sh`가 태그를 붙인다. (2026-11-30 정정. 이전에는 contract 칸 `image.tagPattern`에 정규식을 적었다. seren-infra SDD 4.9.1의 자리에는 tag 모양이 들어가고, 정규식은 블로그 쪽 확인에만 남는다) (2026-11-30 변경. 이전에는 image 이름이 "GHCR의 블로그 package"였다) | FR-273 |
| GHCR pull 권한 | 필요 없음. 블로그 image package는 public이다 (12.1) | |
| hostname (`route.hostnamesFile`) | `kibotos.dev`. 전환 전에는 시험용 hostname을 더한다. SOPS 파일 | |
| 콘텐츠 노드 label | `content=kibotos-blog` (seren-infra가 붙인다) | FR-282 |
| 콘텐츠 폴더 | seren-infra의 PersistentVolume `kibotos-blog-content`(`ReadOnlyMany`)를 PVC `blog-content`로 받아 `/content`에 `readOnly`로 mount | FR-282 |
| 공유 카드 cache | PVC `blog-og-cache`, StorageClass `local-path`, 1 GiB, `/og-cache` | FR-283 |
| 화면이 아닌 경로 패턴, locale prefix 목록 | `dist/maintenance/config.json` (4.12). 점검 HTML은 seren-infra가 갖는다 | FR-285, FR-286 |
| 백업 대상 폴더, 검사 규칙, 주기 | 콘텐츠 폴더 전체, 4.9.7의 검사 규칙, 하루 한 번 | NFR-27, FR-284 |
| access log, L7 flow (`route.accessLog`, `route.l7Flow`) | 둘 다 `false` | NFR-44, DR-12 |
| egress (`egressTo`) | 빌드 Job: GitHub(`github.com`), GHCR(`ghcr.io`와 그 blob 저장소), npm registry. cache 비우기 Job: Cloudflare API(`api.cloudflare.com`), `SITE_URL`과 `WARM_ORIGIN`의 host. 블로그 Pod: 없음 | 9.4 |
| zone 필수 값 | 4.9.3의 zone 설정 표 | NFR-43, NFR-45 (2026-11-30 추가) |
| Cache Rule, Redirect | `deploy/cloudflare.yaml` (블로그가 Cloudflare에 직접 둔다) | FR-287 |

### 10.3 그 밖

- CI에는 시크릿이 없다. CI는 fixture 콘텐츠로 빌드하고 테스트하며, `Dockerfile`을 push 없이 빌드해 본다. image는 cluster 안의 빌드 Job만 만들어 올린다. (2026-11-30 변경. 이전에는 "배포는 서버에서 운영자가 한다")
- cluster의 설정 값은 seren-infra 레포의 manifest에 이름으로만 나오고, 시크릿 값은 SOPS로 암호화된 채로만 있다. (2026-11-30 변경. 이전에는 "서버의 환경 변수 파일은 systemd unit과 배포 명령이 읽는다. 파일 이름과 경로는 `deploy/`의 설정 틀에 변수로만 나온다")
- 레포의 `.env.example`은 10.1 표의 이름과 한 줄 설명만 담는다.
