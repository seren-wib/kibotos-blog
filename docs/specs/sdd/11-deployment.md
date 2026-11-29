## 11. 배포

절차의 세부는 SIP가 맡는다. 여기에는 브랜치 모델, 환경, 배치만 적는다. 배포 명령의 순서는 4.9.2에 있다.

### 11.1 브랜치 모델

- `main` 하나가 배포 기준이다. 작업은 `main`에서 딴 브랜치에서 하고 PR로 합친다. 합치려면 CI(lint, type check, 테스트)가 통과해야 한다 (NFR-24).
- `main`에 합쳐도 사이트가 바뀌지 않는다. 운영자가 서버에서 배포 명령을 돌려야 나간다. 코드 배포와 콘텐츠 반영이 같은 명령이다 (FR-141).
- 문서만 바뀐 PR은 배포하지 않는다. `docs-sync` 워크플로가 문서를 빌드한다.

### 11.2 환경

| 환경 | 주소 | 콘텐츠 | 용도 |
| --- | --- | --- | --- |
| 로컬 | `localhost` | fixture | 개발, 단위·화면·종단 테스트 |
| CI | GitHub Actions 안 | fixture | PR 검사 (NFR-25) |
| 서버 | `https://kibotos.dev` | 실제 콘텐츠 폴더 | 운영 |

preview 환경은 두지 않는다. 서버가 한 대이고, 새 빌드는 전환 전에 쉬는 색의 포트에서 상태 확인을 받는다 (4.9.2의 6단계).

### 11.3 배치

| 부품 | 어디에 | 어떻게 뜨는가 |
| --- | --- | --- |
| Next.js 프로세스 (blue, green) | 노트북 서버, loopback | systemd 템플릿 unit. `current` release의 `next start` |
| nginx | 노트북 서버, loopback | systemd. 활성 포트 파일 하나를 include한다 |
| `cloudflared` | 노트북 서버 | systemd. Cloudflare로 나가는 연결만 연다 |
| 콘텐츠 폴더 | 노트북 서버 | 글쓴이가 파일을 넣는다. rclone이 Google Drive로 동기화한다 (NFR-27) |
| edge 규칙 (cache, redirect, HTTPS) | Cloudflare | 대시보드에서 한 번 넣는다. 값은 `deploy/cloudflare.md` |
| 점검 화면 Worker (2026-11-29 추가) | Cloudflare Workers | 운영자가 개발 기기에서 `npm run deploy:worker`. route는 `kibotos.dev/*`. 기본 노드가 답하지 못하면 추가 노드의 대비 hostname으로 넘긴다 (4.12.2, 같은 날 추가) |
| 추가 노드 (2026-11-29 추가) | Google Cloud VM. 평소에는 없다 | 운영자가 기본 노드에서 `deploy node add <이름>`. 배치는 노트북 서버와 같고 콘텐츠 폴더와 레포 clone이 없다 (4.9.6). 자기 Tunnel과 대비 hostname을 갖는다 (같은 날 추가) |
| 콘텐츠 백업 (2026-11-29 추가) | 노트북 서버 | systemd timer가 하루 한 번 `deploy/backup.sh` (4.9.7) |

### 11.4 전환

kibotos.dev를 옛 블로그에서 이 서버로 옮기는 날의 순서다. 각 단계의 값과 확인은 SIP에 적는다.

1. 서버에서 실제 콘텐츠로 빌드해 Tunnel의 시험용 hostname으로 확인한다. 옛 사이트맵 주소 279개와 redirect 규칙 표본을 돌린다 (NFR-21).
2. 옛 블로그에 `archive.kibotos.dev`를 붙이고 noindex를 건다 (NFR-28). noindex는 요청 host가 `archive.kibotos.dev`일 때만 붙게 건다(옛 레포 `next.config.js` `headers()`의 `has` host 조건으로 `X-Robots-Tag: noindex`). 옛 배포 하나가 이 단계부터 3단계까지 두 host를 같이 내보내기 때문이다. host 조건 없이 걸면 그 사이 `kibotos.dev`도 noindex가 된다. 확인: `kibotos.dev` 응답에 noindex가 없고 `archive.kibotos.dev` 응답에는 있다. (2026-11-29 변경. 이전에는 모든 화면에 noindex를 건다고만 적었다)
3. `kibotos.dev`를 Tunnel에 붙인다. DNS 변경이라 개발자가 한다. 확인: 바뀐 뒤 `kibotos.dev` 응답에 noindex가 없다.
4. Search Console에 사이트맵을 다시 낸다.

(2026-11-29 추가) 점검 화면 Worker는 1단계에서 시험용 hostname의 route로 먼저 확인하고, 3단계에서 `kibotos.dev`를 Tunnel에 붙인 뒤 `kibotos.dev/*` route를 붙인다. 확인: 서버가 떠 있을 때 표본 주소의 응답이 Worker를 붙이기 전과 같다 (FR-237).

되돌리기는 `kibotos.dev`의 DNS 레코드를 옛 값으로 돌리는 것이다. (2026-11-29 추가) 그래서 되돌릴 수 있는 기간(전환 뒤 14일) 동안 옛 Vercel 프로젝트에서 `kibotos.dev` 도메인을 떼지 않는다. 떼면 DNS를 돌려도 Vercel이 그 host를 받지 않는다. 시험용 hostname은 전환이 끝나면 지운다(개발자 결정). STP 8.1에서 서버를 내리거나 깨진 빌드를 넣는 행을 다시 돌려야 하면 그때 다시 만든다. 지운 채로 두면 그 행을 운영 `kibotos.dev`에서 돌리게 되기 때문이다.
