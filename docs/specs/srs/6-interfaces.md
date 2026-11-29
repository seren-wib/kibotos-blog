## 6. 외부 인터페이스

### 6.1 사이트맵

`<locale>`은 `kr` 또는 `en`이다. "색인"은 `/sitemap.xml`에 들어가는 주소다.

```
/                                              -> /kr/ 또는 /en/ (브라우저 언어, 307)
/<locale>/                                     홈: 셸 + 기본 창 3개                색인
/<locale>/blog/<parent>/                       상위 카테고리 폴더 창               색인
/<locale>/blog/<parent>/<category>/            카테고리 폴더 창                    색인
/<locale>/blog/<parent>/<category>/<slug>/     글 창                               색인
/<locale>/glossary/                            용어사전 창 (#<slug>로 용어 위치)
/<locale>/about/                               프로필 창
/<locale>/playground/                          플레이그라운드 창
/<locale>/playground/<lang>/                   플레이그라운드 창, 그 언어
/<locale>/notices/                             공지사항 창 (2026-11-29 추가)
/<locale>/privacy/                             개인정보처리방침 창 (2026-11-29 추가)
/<locale>/projects/                            -> https://archive.kibotos.dev/<locale>/projects/ (308)

/feed.xml                                      전체 RSS (KR)
/en/feed.xml                                   전체 RSS (EN)
/tags/<tag>/feed.xml                           카테고리별 RSS (KR)
/en/tags/<tag>/feed.xml                        카테고리별 RSS (EN)
/sitemap.xml
/robots.txt
/ads.txt
/static/images/...                             글 이미지
/og/<locale>/<slug>-<hash>.png                 글마다 공유 카드 이미지 (2026-11-29 추가)

옛 주소 (옛 블로그 data/redirects.js 규칙 176개) -> 지금 주소 (308 한 번)
언어 접두사 없는 그 밖의 주소                  -> /kr/... (308 한 번)
.../page/<n>/ (옛 쪽 번호 주소)                -> 쪽 번호를 뗀 주소 (308 한 번)
그 밖의 주소                                    404 오류 대화상자

서버가 응답하지 못하고 캐시에 없는 주소        503 점검 화면 (2026-11-29 추가)
```

공지사항 창의 주소와 공유 카드 이미지의 주소 형식은 SDD가 정한 것을 옮겨 적었다 (2026-11-29). 글 목록 창, 검색 결과 창, RSS 구독 창의 주소 형식과, 홈에서 용어사전·프로필·플레이그라운드 창을 열 때 주소에 표시하는 형식은 SDD에서 정한다 (FR-151). 색인 대상이 아니다.

### 6.2 API

해당 없음. 서버가 받는 쓰기 요청이 없다. 창이 열릴 때 받는 정적 데이터 파일(다음 글 50개, 용어사전 글자 파일, 검색 색인, 공지 목록)의 경로와 형식은 SDD에서 정한다. 노드를 붙이고 빼는 것은 운영자가 서버에서 돌리는 명령이고 HTTP API가 아니다 (2026-11-29 변경. 공지 목록과 노드 문장을 더했다). 옛 블로그의 `/api/newsletter`는 옮기지 않는다.

### 6.3 외부 서비스

| 서비스 | 방향 | 쓰는 것 |
| --- | --- | --- |
| giscus | 브라우저 → giscus.app → GitHub Discussions | 옛 레포 Discussions, 글 pathname으로 찾기 (2026-11-29 변경. 이전에는 pathname mapping) |
| CDN | 방문자 → CDN → 서버 | 캐시, HTTPS, 서버가 응답하지 못할 때의 점검 화면 (2026-11-29 변경. 점검 화면을 더했다) |
| Compiler Explorer | 브라우저 → godbolt.org | 플레이그라운드의 C, C++ 컴파일과 실행 |
| 방문 분석 도구 (SDD에서 고름) | 브라우저 → 분석 도구 | 조회 수, 유입 경로. 운영자는 그 도구의 대시보드에서 본다 |
| Google Search Console | 운영자 → Google | 사이트맵 제출, 새 글 URL 검사 |
| Google AdSense | 브라우저 → Google | `ads.txt`, 수동 광고 단위. 사이트 승인을 받은 뒤에 켠다 (2026-11-29 변경. 이전에는 이름에 "(2차)"를 붙였다) |
| Google Drive | 서버 → Drive | 콘텐츠 폴더 백업 |
| Google Cloud | 운영자 → VM, CDN → VM | 자원이 모자랄 때 붙이는 노드. VM은 서버 구축 작업이 만든다 (2026-11-29 추가) |

(2026-11-29 변경. 이전에는 이 표에 "Google Fonts, 브라우저 → Google, 로고 글꼴 DotGothic16" 줄이 있었다. 글꼴을 자체 호스팅하기로 해 뺐다. 7.2)

### 6.4 수집하는 데이터 목록

2026-11-29 추가. 어느 도구가 방문자의 무엇을 어디에 두는지 한 표로 적는다. 개인정보처리방침의 수집 항목(FR-251)과 같은 내용이다 (DR-17). "동의"는 개인정보 동의(SPMP 8.1)가 덮는지다. 정해지지 않은 칸은 미결로 적었다.

| 도구 | 받거나 저장하는 것 | 어디에 | 목적 | 동의 |
| --- | --- | --- | --- | --- |
| 이 사이트 (화면 설정) | 화면 모드, 부팅 화면을 봤는지, 읽은 공지 id, 동의 선택(수락이나 거부와 그 날짜) | 방문자 브라우저의 localStorage, sessionStorage | 화면을 방문자가 맞춘 대로 보여주기 | 받지 않는다. 방문자를 가리는 정보가 아니고 서버로 가지 않는다 |
| 이 사이트 (서버) | 없음. 요청 단위 기록을 남기지 않는다 | 해당 없음 | 해당 없음 | 해당 없음 |
| Cloudflare (CDN, Tunnel) | 접속 주소(IP), 요청 헤더 | Cloudflare의 서버 | 요청을 받아 전달하고 공격을 막기 | 받지 않는다. 접속에 꼭 필요하다 |
| Cloudflare Web Analytics | 조회한 주소, 유입 경로의 집계 (FR-175). 쿠키와 브라우저 저장소를 쓰지 않는다 (NFR-30) | Cloudflare의 서버 | 어느 글이 얼마나 읽히는지 보기 | 받지 않는다 (지금 설계 기준) |
| 쿠키를 쓰는 방문 분석 도구 | 미결 | 미결 | 미결 | 받는다 (SPMP 8.1). 수락하지 않으면 부르지 않는다 (FR-260). 도구와 항목은 SPMP 8.2 미결 |
| Google AdSense | 광고 쿠키. Google과 광고 협력사가 이전 방문을 바탕으로 광고를 내는 데 쓴다 | 방문자 브라우저의 쿠키, Google의 서버 | 광고 | 받는다 (SPMP 8.1). 수락하지 않으면 광고 script를 부르지 않는다 (FR-259) |
| giscus, GitHub | 댓글을 쓰려고 GitHub에 로그인한 방문자의 로그인 세션(`giscus-session`), 댓글 내용, GitHub 계정 | 방문자 브라우저의 localStorage, giscus와 GitHub의 서버 | 댓글 | 미결. 방문자가 직접 요청한 기능에 필요한 저장이라 동의 없이 두는 안이 있다 (SPMP 8.2) |
| Compiler Explorer | 방문자가 플레이그라운드에 쓴 C, C++ 코드 | godbolt.org의 서버 | 코드 컴파일과 실행 | 받지 않는다. 실행 전에 화면이 전송 사실을 알린다 (FR-161) |

- 보유 기간과 국외 이전 여부는 도구마다 그 업체의 약관을 확인해 방침에 적는다. 아직 확인하지 않았다 (7.2).
- 이 표에 든 업체의 서버는 한국 밖에 있을 수 있다. 방침의 국외 이전 항목(FR-250)이 이것을 다룬다.
