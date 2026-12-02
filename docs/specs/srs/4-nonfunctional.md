## 4. 비기능 요구사항

수치는 구현 전에 잡은 목표다. 구현 뒤 잰 값은 STP 인수 체크리스트에 적는다.

| ID | 분류 | 요구사항 | 측정 |
| --- | --- | --- | --- |
| NFR-1 | 성능 | 글 주소의 Lighthouse 모바일 Performance 점수가 80 이상이다. | Lighthouse CLI, 글 주소 3개의 중앙값 |
| NFR-2 | 성능 | 홈에서 미리 받아 둔 글의 창은 클릭 뒤 300 ms 안에 본문이 보인다. | Playwright로 클릭부터 본문 요소 표시까지, 데스크톱 폭, 10회 중앙값 |
| NFR-3 | 성능 | 홈 첫 화면이 받는 전송량은 글꼴을 포함해 1.5 MB 이하다. | 브라우저 네트워크 기록의 transferred 합 |
| NFR-4 | 성능 | 글꼴 파일과 이미지는 CDN과 브라우저에 1년 캐시된다. | 응답의 `Cache-Control: max-age=31536000` |
| NFR-5 | 가용성 | 블로그 Pod가 하나도 응답하지 않아도 CDN에 캐시된 글 주소는 200을 준다. 버티는 시간은 SDD에서 정한다. (2026-11-30 변경. 이전에는 "서버가 꺼져 있어도"였다) | 블로그 Deployment의 replica를 0으로 둔 상태에서 글 주소 `curl` (2026-11-30 변경. 이전에는 "서버 프로세스를 내린 상태에서"였다) |
| NFR-6 | 신뢰성 | 빌드 Job이 실패하면 image를 push하지 않아 이전 image가 계속 나간다. (2026-11-30 변경. 이전에는 "콘텐츠 반영 빌드가 실패하면 이전 빌드가 계속 나간다"였다) | 깨진 mdx를 넣고 빌드 Job을 돌린 뒤 GHCR에 새 tag가 없고, 블로그 Deployment의 image tag가 그대로이며 기존 글 주소가 200 (2026-11-30 변경. 이전에는 "반영 명령을 돌린 뒤 기존 글 주소 200"이었다) |
| NFR-7 | 신뢰성 | 콘텐츠 반영 중에도 요청이 실패하지 않는다. | 빌드 Job과 rollout이 도는 동안 1초 간격 `curl`에서 5xx 0건 (2026-11-30 변경. 이전에는 "반영 명령을 돌리는 동안"이었다. 지키는 수단은 rolling update, readiness probe(FR-280), 옛 chunk 유지(FR-276)이고 SDD에 있다) |
| NFR-8 | 보안 | 사이트는 HTTPS로만 열린다. HTTP 요청은 HTTPS로 리다이렉트된다. | `curl -I http://kibotos.dev/`의 응답이 301 또는 308이고 `Location`이 https다 |
| NFR-9 | 보안 | (삭제, 2026-11-30, seren-infra로 이동. 이전에는 "가정 공유기에 들어오는 포트를 열지 않는다", 측정은 "집 공인 IP의 80, 443 포트 스캔 결과 닫힘"이었다. 블로그 앱을 몰라도 cluster 쪽에서 지키는 요구사항이다) | |
| NFR-10 | 보안 | 응답은 Content-Security-Policy 헤더를 갖고, 허용하는 외부 출처는 giscus, Compiler Explorer(godbolt.org), Cloudflare Web Analytics, GA4, AdSense뿐이다. AdSense 출처는 광고 설정 값이 있는 빌드에만, GA4 출처는 측정 ID가 있는 빌드에만 들어간다 (같은 날 GA4를 더했다). (2026-11-29 변경. 이전에는 AdSense 앞에 "(2차)"를 붙였고, 허용 출처에 Google Fonts(로고 글꼴 DotGothic16)가 있었다. 글꼴은 자체 호스팅으로 정해져 뺐다. 7.2) | 응답 헤더의 CSP 출처 목록 |
| NFR-11 | 보안 | 레포에는 시크릿, 토큰, 내부 호스트 이름, 내부 주소가 없다. | CI의 secret scan 0건, 사설 IP 대역과 tailnet 주소 패턴 grep 0건 |
| NFR-12 | 보안 | 플레이그라운드의 SQL, HTML, JavaScript, Python 코드는 방문자 브라우저 안에서만 돈다. C와 C++ 코드는 Compiler Explorer로만 나간다. | 네 언어 실행 중 밖으로 나가는 요청 0건, C와 C++ 실행 중 요청의 host가 godbolt.org뿐 |
| NFR-13 | 개인정보 | 서버는 쿠키를 굽지 않는다. | 응답에 `Set-Cookie` 헤더 0건 |
| NFR-14 | 접근성 | 누를 수 있는 것은 `button`이나 `a` 요소이고 글자가 없는 것은 `aria-label`을 갖는다. 달토끼를 부르는 달(FR-189)은 숨겨 둔 장난이라 예외다 (2026-11-29 변경. 예외를 더했다. 7.1) | axe 검사의 name·role 위반 0건 |
| NFR-15 | 접근성 | 장식(바탕 장면 그림과 그 위 Canvas)은 `aria-hidden`이다. (2026-11-29 변경. 이전에는 장식을 구름, 별, 달, 도심으로 적었다) | 접근성 트리에 장식 요소 0개 |
| NFR-16 | 접근성 | 본문 글자와 배경의 명암비는 Light, Dark 모두 4.5:1 이상이다. | axe 검사의 color-contrast 위반 0건 (글 창 본문) |
| NFR-17 | 반응형 | 폭 1920과 390에서 문서에 가로 스크롤이 생기지 않는다. | 두 폭에서 `scrollWidth <= clientWidth` |
| NFR-18 | 호환 | Chromium(Chrome, Edge), Firefox, WebKit(Safari) 엔진의 현재 버전에서 기능이 동작한다. (2026-11-29 변경. 이전에는 "1차 기능"이라고 적었다) | Playwright의 chromium, firefox, webkit에서 종단 테스트 통과 |
| NFR-19 | 호환 | JavaScript가 꺼져 있어도 글 주소에서 본문을 읽을 수 있다. | JavaScript를 끈 브라우저에서 본문 마지막 문단이 보인다 |
| NFR-20 | 품질 | 사이트 안 링크 중 깨진 것이 없다. | 빌드 뒤 링크 검사에서 4xx·5xx 0건 |
| NFR-21 | 품질 | 옛 블로그 사이트맵의 주소 279개는 전환 뒤 200이거나 리다이렉트 한 번 뒤 200이다. | 전환 전에 받아 둔 옛 사이트맵 주소 표를 `curl`로 돈 결과 |
| NFR-22 | 품질 | 화면에 쓰는 그림, 글꼴, 커서는 출처와 라이선스가 적힌 목록에 있다. | 자산 목록 파일과 `public/`의 파일을 대조해 빠진 것 0개 |
| NFR-23 | 유지보수 | 테스트 이름은 확인하는 요구사항 ID로 시작한다. | ID 없는 테스트 0개 (스크립트 대조) |
| NFR-24 | 유지보수 | `main`에 합치려면 CI의 lint, type check, 테스트가 통과해야 한다. | 브랜치 보호의 필수 check |
| NFR-25 | 유지보수 | 테스트와 CI 빌드는 레포의 fixture 콘텐츠만으로 돈다. | 콘텐츠 폴더가 없는 환경에서 CI 통과 |
| NFR-26 | 비용 | 블로그가 직접 쓰는 외부 서비스(Cloudflare CDN과 Workers, GitHub과 GHCR, giscus)의 비용은 0원이다. cluster의 비용(Google Cloud 포함)은 seren-infra 몫이다. (2026-11-30 변경. 이전에는 "Google Cloud 노드가 없는 달에 나가는 외부 서비스 비용은 0원이다. 노드를 뺄 때 VM, 디스크, 고정 외부 주소를 지운 것까지를 없다고 친다"였다. 2026-11-29 변경. 그 전에는 달마다 0원이라고 적었다) | Cloudflare(Workers 포함), GitHub(GHCR 포함), giscus 요금제가 무료 플랜 (2026-11-30 변경. 이전에는 "노드를 붙이지 않은 달의 Google Cloud 청구액이 0원"이 더 있었다) |
| NFR-27 | 운영 | 콘텐츠 폴더 전체는 하루 한 번 이상 Google Drive로 동기화된다. 동기화를 돌리고 지켜보는 수단은 seren-infra 몫이고, 동기화 전 검사 규칙은 FR-284다. (2026-11-30 변경. 뒤의 문장을 더했다) | seren-infra 모니터링의 마지막 백업 성공 시각 metric이 24시간 이내 (2026-11-30 변경. 이전에는 "동기화 작업의 마지막 성공 시각이 24시간 이내"였다) |
| NFR-28 | 품질 | archive.kibotos.dev의 모든 화면은 noindex다. (2026-11-29 추가) | archive 주소 표본 10개의 응답에 `X-Robots-Tag: noindex` 헤더나 meta robots noindex가 있다 |
| NFR-29 | 보안 | 응답은 `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options` 헤더를 갖는다. (2026-11-29 추가) | 글 주소 응답 헤더에 네 헤더가 있다 |
| NFR-30 | 개인정보 | 수락하지 않은 방문자의 브라우저에는 방문 분석과 광고가 쿠키와 저장소 값을 남기지 않는다. (2026-11-29 추가. 같은 날 변경. 처음에는 "방문 분석은 쿠키와 브라우저 저장소를 쓰지 않는다"였다. 수락한 방문자에게는 쿠키를 쓰는 분석과 광고를 할 수 있게 됐다. DR-12) | 광고 설정 값과 GA4 측정 ID가 있는 빌드에서 저장소가 빈 브라우저와 거부한 브라우저로 모든 script가 돈 뒤 `document.cookie`가 비어 있고 localStorage의 키가 SDD 6.5의 키뿐이다 |
| NFR-31 | 접근성 | 기기가 모션 줄이기(`prefers-reduced-motion: reduce`)를 켜면 바탕 장면의 빛 효과와 화면 애니메이션(진행 막대, NEW! 표시)이 멈춘다. (2026-11-29 추가) | Playwright `reducedMotion: 'reduce'`에서 2초 간격으로 찍은 바탕 Canvas 픽셀이 같고, `document.getAnimations()` 중 실행 중인 것이 0개 |
| NFR-32 | 유지보수 | 화면 문자열은 언어별 문자열 사전에서만 꺼내고 마크업에 직접 쓰지 않는다. (2026-11-29 추가) | 사전 파일 밖 컴포넌트 소스의 한글 문자열 리터럴 0개 (스크립트 검사) |
| NFR-33 | 가용성 | (삭제, 2026-11-30, seren-infra로 이동. 점검 응답은 seren-infra 공용 점검 Worker가 낸다. 이전에는 "서버가 응답하지 못할 때 캐시에 없는 주소의 점검 응답은 요청한 지 5초 안에 온다", 측정은 "서버 프로세스를 내린 상태에서 캐시에 없는 주소 5개의 `curl` 전체 시간이 전부 5초 이하"였다) | |
| NFR-34 | 성능 | 공유 카드 이미지 한 장은 300 KB 이하다. (2026-11-29 추가) | 빌드가 만든 공유 카드 파일 중 가장 큰 것의 크기 |
| NFR-35 | 성능 | 콘텐츠가 바뀌지 않은 글의 공유 카드 이미지는 다시 만들지 않는다. 전제는 cache 폴더가 빌드 사이에 남는 것이다(FR-283). (2026-11-29 추가. 2026-11-30 변경. 전제 문장을 더했다) | 콘텐츠는 그대로 두고 코드만 바꾼 커밋으로 빌드 Job을 다시 돌리면 그 실행이 새로 만든 공유 카드가 0장 (2026-11-30 변경. 이전에는 "반영 명령을 두 번"이었다) (2026-11-30 같은 날 변경. 이전에는 "바뀐 것 없이 빌드 Job을 두 번 돌리면 둘째 실행이"였다. 아무것도 안 바꾼 빌드는 tag가 같아 빌드를 건너뛰므로(SDD 4.9.2) 공유 카드 cache를 쓰지 않는다. STP 8의 리허설 31이 이 방식으로 잰다) |
| NFR-36 | 신뢰성 | (삭제, 2026-11-30, 노드 붙이기와 빼기가 없어졌다. Pod가 빠질 때의 무중단은 NFR-40과 NFR-41이 맡는다. 이전에는 "노드를 붙이고 빼는 동안에도 요청이 실패하지 않는다"였다) | |
| NFR-37 | 신뢰성 | (삭제, 2026-11-30, 노드·release 구조가 없어졌다. 같은 image tag가 같은 응답을 주는 것은 DR-16이 맡는다. 이전에는 "노드가 둘 이상이면 배포가 끝난 뒤 모든 노드가 같은 release를 낸다"였다) | |
| NFR-38 | 가용성 | (삭제, 2026-11-30, 장애 대비 노드와 failover 구조가 없어졌다(failover는 미룬다. 7.1). Pod 하나가 빠지는 경우는 NFR-40과 NFR-41이 맡는다. 이전에는 "노드가 둘 붙어 있을 때 평소 요청은 노트북 서버가 받는다. 노트북 서버의 `cloudflared`가 … 끊겨도 요청이 실패하지 않고, 끊긴 지 5초 안에 추가 노드가 요청을 받는다"였다) | |
| NFR-39 | 호환 | 블로그 image의 Node.js는 24 LTS다. (2026-11-30 추가) | image 안 `node --version`의 major가 24 |
| NFR-40 | 가용성 | 블로그 Pod 하나가 준비되지 않은 상태(health URL이 200이 아님)여도 요청이 실패하지 않는다. (2026-11-30 추가) | replica 2개에서 Pod 하나의 health URL이 실패하게 만든 뒤 60초 동안 1초 간격 `curl`(cache에 없는 주소)에서 5xx 0건 |
| NFR-41 | 가용성 | 블로그 Pod 하나를 지워도 요청이 실패하지 않는다. 근거는 replica 2개 이상, PodDisruptionBudget, readiness probe(FR-280)이고 SDD에 있다. (2026-11-30 추가) | 1초 간격 `curl`(cache에 없는 주소)을 보내는 동안 블로그 Pod 하나를 지우고, 새 Pod가 준비될 때까지 5xx 0건 |
| NFR-42 | 보안 | 블로그 image에는 시크릿이 없다(GHCR push token, cache 비우기 token 포함). (2026-11-30 추가) | image 모든 layer의 secret scan 0건. 도구는 SDD에서 정한다 |
| NFR-43 | 운영 | 블로그 zone의 Cloudflare 설정이 블로그의 필수 값과 같다: Always Use HTTPS 켬, Bot Fight Mode 끔, Email Obfuscation 끔, Browser Cache TTL은 origin 헤더를 따름. zone 설정을 바꾸는 일은 seren-infra 몫이다. NFR-8과 NFR-13이 이 값에 기댄다. (2026-11-30 추가) | Cloudflare API로 받은 zone 설정을 필수 값 넷과 대조해 다른 것 0개 |
| NFR-44 | 개인정보 | cluster 안에 블로그 요청 단위 기록이 남지 않는다: Gateway access log, Hubble L7 flow, 블로그 Pod stdout (DR-12, 6.4). (2026-11-30 추가) | 표지 경로 하나로 요청을 보낸 뒤 Gateway log, Hubble flow, 블로그 Pod log에서 그 경로 0건 |
| NFR-45 | 운영 | 블로그 zone에서 응답 본문을 edge가 고치는 Cloudflare 기능이 꺼져 있다: Rocket Loader, Automatic HTTPS Rewrites, 관리형 robots.txt. 본문(HTML, script, `robots.txt`)은 블로그 image가 낸 그대로 나간다. zone 설정을 바꾸는 일은 seren-infra 몫이다. NFR-10과 FR-125가 이 값에 기댄다. (2026-11-30 추가) | Cloudflare API로 받은 zone 설정에서 세 기능이 전부 꺼져 있다. 같은 글 주소와 `robots.txt`를 블로그 Pod에 직접 받은 본문과 edge로 받은 본문이 같다 |
| NFR-46 | 성능 | 글 창은 고른 글꼴의 파일만 받는다. 설정에 있는 다른 글꼴의 파일은 받지 않는다. 글꼴 파일은 한국어 글자 범위를 나눈 조각(`unicode-range`)이고 화면에 쓰인 글자의 조각만 받는다. 설정 메뉴를 열면 각 글꼴 항목이 자기 글꼴로 그려져 그 이름 글자의 조각을 받는데, 이것은 메뉴를 연 방문자에게만 생긴다. (2026-12-02 추가, FR-289) | 기본 글꼴로 글을 연 브라우저 네트워크 기록에 `ibm-plex-sans-kr`, `nanum-gothic`, `nanum-myeongjo` 글꼴 요청이 0개다 |
