## 4. 비기능 요구사항

수치는 구현 전에 잡은 목표다. 구현 뒤 잰 값은 STP 인수 체크리스트에 적는다.

| ID | 분류 | 요구사항 | 측정 |
| --- | --- | --- | --- |
| NFR-1 | 성능 | 글 주소의 Lighthouse 모바일 Performance 점수가 80 이상이다. | Lighthouse CLI, 글 주소 3개의 중앙값 |
| NFR-2 | 성능 | 홈에서 미리 받아 둔 글의 창은 클릭 뒤 300 ms 안에 본문이 보인다. | Playwright로 클릭부터 본문 요소 표시까지, 데스크톱 폭, 10회 중앙값 |
| NFR-3 | 성능 | 홈 첫 화면이 받는 전송량은 글꼴을 포함해 1.5 MB 이하다. | 브라우저 네트워크 기록의 transferred 합 |
| NFR-4 | 성능 | 글꼴 파일과 이미지는 CDN과 브라우저에 1년 캐시된다. | 응답의 `Cache-Control: max-age=31536000` |
| NFR-5 | 가용성 | 서버가 꺼져 있어도 CDN에 캐시된 글 주소는 200을 준다. 버티는 시간은 SDD에서 정한다. | 서버 프로세스를 내린 상태에서 글 주소 `curl` |
| NFR-6 | 신뢰성 | 콘텐츠 반영 빌드가 실패하면 이전 빌드가 계속 나간다. | 깨진 mdx를 넣고 반영 명령을 돌린 뒤 기존 글 주소 200 |
| NFR-7 | 신뢰성 | 콘텐츠 반영 중에도 요청이 실패하지 않는다. | 반영 명령을 돌리는 동안 1초 간격 `curl`에서 5xx 0건 |
| NFR-8 | 보안 | 사이트는 HTTPS로만 열린다. HTTP 요청은 HTTPS로 리다이렉트된다. | `curl -I http://kibotos.dev/`의 응답이 301 또는 308이고 `Location`이 https다 |
| NFR-9 | 보안 | 가정 공유기에 들어오는 포트를 열지 않는다. | 집 공인 IP의 80, 443 포트 스캔 결과 닫힘 |
| NFR-10 | 보안 | 응답은 Content-Security-Policy 헤더를 갖고, 허용하는 외부 출처는 giscus, Compiler Explorer(godbolt.org), Google Fonts(로고 글꼴 DotGothic16), SDD에서 고른 방문 분석 도구, (2차) AdSense뿐이다. | 응답 헤더의 CSP 출처 목록 |
| NFR-11 | 보안 | 레포에는 시크릿, 토큰, 내부 호스트 이름, 내부 주소가 없다. | CI의 secret scan 0건, 사설 IP 대역과 tailnet 주소 패턴 grep 0건 |
| NFR-12 | 보안 | 플레이그라운드의 SQL, HTML, JavaScript, Python 코드는 방문자 브라우저 안에서만 돈다. C와 C++ 코드는 Compiler Explorer로만 나간다. | 네 언어 실행 중 밖으로 나가는 요청 0건, C와 C++ 실행 중 요청의 host가 godbolt.org뿐 |
| NFR-13 | 개인정보 | 서버는 쿠키를 굽지 않는다. | 응답에 `Set-Cookie` 헤더 0건 |
| NFR-14 | 접근성 | 누를 수 있는 것은 `button`이나 `a` 요소이고 글자가 없는 것은 `aria-label`을 갖는다. | axe 검사의 name·role 위반 0건 |
| NFR-15 | 접근성 | 장식(바탕 장면 그림과 그 위 Canvas)은 `aria-hidden`이다. (2026-11-29 변경. 이전에는 장식을 구름, 별, 달, 도심으로 적었다) | 접근성 트리에 장식 요소 0개 |
| NFR-16 | 접근성 | 본문 글자와 배경의 명암비는 Light, Dark 모두 4.5:1 이상이다. | axe 검사의 color-contrast 위반 0건 (글 창 본문) |
| NFR-17 | 반응형 | 폭 1920과 390에서 문서에 가로 스크롤이 생기지 않는다. | 두 폭에서 `scrollWidth <= clientWidth` |
| NFR-18 | 호환 | Chromium(Chrome, Edge), Firefox, WebKit(Safari) 엔진의 현재 버전에서 1차 기능이 동작한다. | Playwright의 chromium, firefox, webkit에서 종단 테스트 통과 |
| NFR-19 | 호환 | JavaScript가 꺼져 있어도 글 주소에서 본문을 읽을 수 있다. | JavaScript를 끈 브라우저에서 본문 마지막 문단이 보인다 |
| NFR-20 | 품질 | 사이트 안 링크 중 깨진 것이 없다. | 빌드 뒤 링크 검사에서 4xx·5xx 0건 |
| NFR-21 | 품질 | 옛 블로그 사이트맵의 주소 279개는 전환 뒤 200이거나 리다이렉트 한 번 뒤 200이다. | 전환 전에 받아 둔 옛 사이트맵 주소 표를 `curl`로 돈 결과 |
| NFR-22 | 품질 | 화면에 쓰는 그림, 글꼴, 커서는 출처와 라이선스가 적힌 목록에 있다. | 자산 목록 파일과 `public/`의 파일을 대조해 빠진 것 0개 |
| NFR-23 | 유지보수 | 테스트 이름은 확인하는 요구사항 ID로 시작한다. | ID 없는 테스트 0개 (스크립트 대조) |
| NFR-24 | 유지보수 | `main`에 합치려면 CI의 lint, type check, 테스트가 통과해야 한다. | 브랜치 보호의 필수 check |
| NFR-25 | 유지보수 | 테스트와 CI 빌드는 레포의 fixture 콘텐츠만으로 돈다. | 콘텐츠 폴더가 없는 환경에서 CI 통과 |
| NFR-26 | 비용 | 달마다 나가는 외부 서비스 비용은 0원이다. | CDN, GitHub, giscus 요금제가 무료 플랜 |
| NFR-27 | 운영 | 콘텐츠 폴더는 하루 한 번 이상 Google Drive로 동기화된다. | 동기화 작업의 마지막 성공 시각이 24시간 이내 |
| NFR-28 | 품질 | archive.kibotos.dev의 모든 화면은 noindex다. (2026-11-29 추가) | archive 주소 표본 10개의 응답에 `X-Robots-Tag: noindex` 헤더나 meta robots noindex가 있다 |
| NFR-29 | 보안 | 응답은 `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options` 헤더를 갖는다. (2026-11-29 추가) | 글 주소 응답 헤더에 네 헤더가 있다 |
| NFR-30 | 개인정보 | 방문 분석은 쿠키와 브라우저 저장소를 쓰지 않는다. (2026-11-29 추가) | 분석 스크립트가 돈 뒤 `document.cookie`와 localStorage에 분석 도구의 키 0개 |
| NFR-31 | 접근성 | 기기가 모션 줄이기(`prefers-reduced-motion: reduce`)를 켜면 바탕 장면의 빛 효과와 화면 애니메이션(진행 막대, NEW! 표시)이 멈춘다. (2026-11-29 추가) | Playwright `reducedMotion: 'reduce'`에서 2초 간격으로 찍은 바탕 Canvas 픽셀이 같고, `document.getAnimations()` 중 실행 중인 것이 0개 |
| NFR-32 | 유지보수 | 화면 문자열은 언어별 문자열 사전에서만 꺼내고 마크업에 직접 쓰지 않는다. (2026-11-29 추가) | 사전 파일 밖 컴포넌트 소스의 한글 문자열 리터럴 0개 (스크립트 검사) |
