## 10. 환경과 시크릿

이름과 어디 있는지만 적는다. 값은 어디에도 적지 않는다. 환경은 셋이다: 로컬(개발자 기기), CI(GitHub Actions), 서버(노트북 서버). 추가 노드(4.9.6)는 서버 환경에 든다. (2026-11-29 추가)

| 이름 | 종류 | 설정 위치 | 환경 |
| --- | --- | --- | --- |
| `CONTENT_DIR` | 설정. 콘텐츠 폴더의 경로. 없으면 빌드가 실패한다 | 로컬과 CI는 `test:`로 시작하는 npm script만 `tests/fixtures/content`로 준다. `build`, `check:content`, `generate`는 넣지 않고 환경의 값을 쓴다 (4.7.1, STP 1.3). 서버는 환경 변수 파일 (2026-11-29 변경. 이전에는 "로컬과 CI는 npm script가 `tests/fixtures/content`로 준다"고만 적어, `build`도 fixture를 기본값으로 갖는 것으로 읽혔다) | 로컬, CI, 서버 |
| `SITE_URL` | 설정. canonical, 사이트맵, 피드의 절대 주소 앞부분 | 코드의 기본값이 `https://kibotos.dev`. 로컬 확인 때만 `.env.local`로 바꾼다 | 로컬, CI, 서버 |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | 공개 값. Cloudflare Web Analytics 사이트 token. 없으면 beacon을 넣지 않는다 | 서버의 환경 변수 파일. 테스트는 가짜 값 | 서버 |
| `NEXT_PUBLIC_GISCUS_REPO`, `NEXT_PUBLIC_GISCUS_REPO_ID`, `NEXT_PUBLIC_GISCUS_CATEGORY`, `NEXT_PUBLIC_GISCUS_CATEGORY_ID` | 공개 값. 옛 레포의 Discussions를 가리킨다 | `src/data/site.ts`의 상수. 환경마다 다르지 않아 환경 변수로 두지 않는다 | 전부 |
| `PORT` | 설정. Next.js 프로세스가 붙는 loopback 포트. blue와 green이 다르다 | systemd unit | 서버 |
| `CLOUDFLARE_ZONE_ID` | 설정. cache를 비울 zone | 서버의 환경 변수 파일 | 서버 |
| `CLOUDFLARE_API_TOKEN` | 시크릿. 그 zone의 cache 비우기 권한만 가진 token | 서버의 환경 변수 파일 (권한 600, 레포 밖) | 서버 |
| Tunnel 자격 증명 | 시크릿. `cloudflared`가 Tunnel에 붙을 때 쓴다 | 서버의 `cloudflared` 설정 폴더 | 서버 |
| rclone 설정 | 시크릿. Google Drive 접근 token(OAuth refresh token과 직접 등록한 OAuth client의 ID, secret. 범위 `drive.file`. 4.9.7) | 서버의 rclone 설정 파일. 서버 구축 작업이 관리한다 (2026-11-29 변경. token의 종류와 범위를 더했다. 같은 날 client를 rclone 기본 client에서 직접 등록한 것으로 바꿨다) | 서버 |
| Tunnel 자격 증명, 추가 노드 (2026-11-29 추가) | 시크릿. 추가 노드의 Tunnel에 붙을 때 쓴다. 노드마다 Tunnel이 따로라 자격 증명도 노드마다 다르다 (4.9.6) | 그 노드의 `cloudflared` 설정 폴더 | 서버 |
| `NEXT_PUBLIC_ADSENSE_CLIENT` (2026-11-29 추가) | 공개 값. AdSense 게시자 ID. 없으면 광고 단위와 광고 script를 넣지 않고 CSP에 AdSense 출처도 넣지 않는다 (FR-229) | 서버의 환경 변수 파일. 사이트 승인 전에는 비워 둔다. 테스트는 가짜 값을 준 빌드와 뺀 빌드를 둘 다 돌린다 | 로컬, CI(가짜 값), 서버 |
| `NEXT_PUBLIC_ADSENSE_SLOT_END` (2026-11-29 추가. 같은 날 변경. 이전에는 본문 안 단위의 `NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE`도 있었다) | 공개 값. 본문 끝 광고 단위 ID. 없으면 광고를 그리지 않는다 | 서버의 환경 변수 파일. 테스트는 가짜 값 | 로컬, CI(가짜 값), 서버 |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` (2026-11-29 추가) | 공개 값. GA4 측정 ID. 없으면 GA4 script를 넣지 않고 CSP에 GA4 출처도 넣지 않는다 (FR-265) | 서버의 환경 변수 파일. 테스트는 가짜 값을 준 빌드와 뺀 빌드를 둘 다 돌린다 | 로컬, CI(가짜 값), 서버 |
| `OG_CACHE_DIR` (2026-11-29 추가) | 설정. 공유 카드 이미지 cache 폴더. 없으면 레포의 `.cache/og/`(git에 넣지 않는다) | 서버의 환경 변수 파일. 배포 루트의 `og-cache/`를 가리킨다 | 로컬, CI, 서버 |
| 노드 SSH 키 (2026-11-29 추가) | 시크릿. 기본 노드가 추가 노드에 닿을 때 쓴다 | 기본 노드의 SSH 설정. 서버 구축 작업이 관리한다 | 서버 |
| `WARM_ORIGIN` (2026-11-29 추가) | 설정. 배포 11단계가 edge cache를 채울 때 요청을 보내는 주소. 없으면 `SITE_URL` (4.9.2) | 서버의 환경 변수 파일. 전환 전에는 시험용 hostname, 전환 뒤에는 지운다 | 서버 |
| `BACKUP_REMOTE` (2026-11-29 추가) | 설정. 콘텐츠 백업을 보낼 rclone remote 이름과 Drive 폴더 (4.9.7) | 서버의 환경 변수 파일 | 서버 |
| `FALLBACK_ORIGINS`, `FALLBACK_KEY` (2026-11-29 추가) | 설정과 시크릿. 점검 화면 Worker가 기본 노드가 답하지 못할 때 차례로 부르는 대비 hostname 목록과, 그 요청에 붙이는 비밀 헤더 값 (4.12.2). 목록이 비면 대비 경로 없이 점검 화면을 낸다 | Worker의 secret(`wrangler secret put`). 레포와 `wrangler.toml`에 없다. 같은 비밀 값이 Cloudflare WAF 규칙에도 들어간다 | Cloudflare Workers |
| `CLOUDFLARE_ACCOUNT_ID`, Worker 배포 token (2026-11-29 추가) | 설정과 시크릿. `wrangler deploy`가 쓴다. token은 Workers 편집 권한만 갖는다 | 운영자 개발 기기의 환경 변수. 레포와 서버에 없다 | 로컬 (배포할 때만) |

- CI에는 시크릿이 없다. CI는 fixture 콘텐츠로 빌드하고 테스트만 한다. 배포는 서버에서 운영자가 한다.
- 서버의 환경 변수 파일은 systemd unit과 배포 명령이 읽는다. 파일 이름과 경로는 `deploy/`의 설정 틀에 변수로만 나온다.
- 레포의 `.env.example`은 이 표의 이름과 한 줄 설명만 담는다.
