## 10. 환경과 시크릿

이름과 어디 있는지만 적는다. 값은 어디에도 적지 않는다. 환경은 셋이다: 로컬(개발자 기기), CI(GitHub Actions), 서버(노트북 서버).

| 이름 | 종류 | 설정 위치 | 환경 |
| --- | --- | --- | --- |
| `CONTENT_DIR` | 설정. 콘텐츠 폴더의 경로. 없으면 빌드가 실패한다 | 로컬과 CI는 npm script가 `tests/fixtures/content`로 준다. 서버는 환경 변수 파일 | 로컬, CI, 서버 |
| `SITE_URL` | 설정. canonical, 사이트맵, 피드의 절대 주소 앞부분 | 코드의 기본값이 `https://kibotos.dev`. 로컬 확인 때만 `.env.local`로 바꾼다 | 로컬, CI, 서버 |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | 공개 값. Cloudflare Web Analytics 사이트 token. 없으면 beacon을 넣지 않는다 | 서버의 환경 변수 파일. 테스트는 가짜 값 | 서버 |
| `NEXT_PUBLIC_GISCUS_REPO`, `NEXT_PUBLIC_GISCUS_REPO_ID`, `NEXT_PUBLIC_GISCUS_CATEGORY`, `NEXT_PUBLIC_GISCUS_CATEGORY_ID` | 공개 값. 옛 레포의 Discussions를 가리킨다 | `src/data/site.ts`의 상수. 환경마다 다르지 않아 환경 변수로 두지 않는다 | 전부 |
| `PORT` | 설정. Next.js 프로세스가 붙는 loopback 포트. blue와 green이 다르다 | systemd unit | 서버 |
| `CLOUDFLARE_ZONE_ID` | 설정. cache를 비울 zone | 서버의 환경 변수 파일 | 서버 |
| `CLOUDFLARE_API_TOKEN` | 시크릿. 그 zone의 cache 비우기 권한만 가진 token | 서버의 환경 변수 파일 (권한 600, 레포 밖) | 서버 |
| Tunnel 자격 증명 | 시크릿. `cloudflared`가 Tunnel에 붙을 때 쓴다 | 서버의 `cloudflared` 설정 폴더 | 서버 |
| rclone 설정 | 시크릿. Google Drive 접근 token | 서버의 rclone 설정 파일. 서버 구축 작업이 관리한다 | 서버 |

- CI에는 시크릿이 없다. CI는 fixture 콘텐츠로 빌드하고 테스트만 한다. 배포는 서버에서 운영자가 한다.
- 서버의 환경 변수 파일은 systemd unit과 배포 명령이 읽는다. 파일 이름과 경로는 `deploy/`의 설정 틀에 변수로만 나온다.
- 레포의 `.env.example`은 이 표의 이름과 한 줄 설명만 담는다.
