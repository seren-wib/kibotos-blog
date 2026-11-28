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
