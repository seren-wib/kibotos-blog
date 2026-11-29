### 3.14 빌드와 배포

2026-11-30 추가. 블로그는 코드와 콘텐츠 폴더를 함께 빌드한 container image로 나간다. 빌드 Job이 image를 GHCR에 push하고, seren-infra의 Argo CD가 블로그 Deployment에 rollout한다. 콘텐츠 변경으로 빌드를 시작하는 것은 FR-141이다.

| ID | 요구사항 | 검증 |
| --- | --- | --- |
| FR-272 | 빌드 Job은 코드와 콘텐츠 폴더를 넣은 container image 하나를 만들어 GHCR에 push한다. (2026-11-30 추가) | fixture 콘텐츠로 빌드한 image를 콘텐츠 폴더 mount 없이 container로 띄우면 fixture 글 주소가 200이다. |
| FR-273 | image tag는 `<코드 sha7>-<콘텐츠 hash7>`이다. 코드 sha7은 빌드한 커밋 sha의 앞 7자, 콘텐츠 hash7은 콘텐츠 폴더 내용 hash의 앞 7자다. (2026-11-30 추가) | 같은 코드에서 콘텐츠 한 파일만 바꿔 두 번 빌드하면 tag가 다르고, 아무것도 안 바꾸고 두 번 빌드하면 tag가 같다. |
| FR-274 | `main`에 코드가 합쳐지면 빌드 Job이 시작된다. (2026-11-30 추가) | `main`에 커밋 하나를 합친 뒤 새 tag의 image가 GHCR에 생기고 그 tag의 앞 7자가 그 커밋 sha다. |
| FR-275 | 빌드 Job은 한 번에 하나만 돈다. 돌고 있을 때 들어온 시작 요청은 앞 Job이 끝난 뒤 돈다. (2026-11-30 추가) | Job이 도는 중에 시작을 한 번 더 걸면 두 Job의 실행 시간이 겹치지 않고 둘째 Job도 끝난다. |
| FR-276 | 빌드 Job은 직전 image 2개의 `.next/static` 파일을 새 image에 넣는다. 열려 있던 탭이 옛 chunk를 받을 수 있게 하는 것이고 NFR-7을 지키는 수단이다. (2026-11-30 추가) | 코드를 바꿔 세 번 연달아 빌드한 셋째 image 안에 첫째·둘째 빌드의 chunk 파일이 다 있다. |
| FR-277 | 새 image의 rollout이 끝나면 CDN cache를 비운다. (2026-11-30 추가) | 글 하나를 더해 반영한 뒤, 반영 전에 cache에 들어 있던 최신 글 목록 주소를 `curl`하면 새 글이 있다. |
| FR-278 | 운영자는 블로그를 직전 image tag로 되돌린다. 콘텐츠 폴더는 되돌리지 않는다. (2026-11-30 추가) | 되돌린 뒤 블로그 Deployment의 image tag가 직전 tag이고, 마지막 빌드에서만 있던 글 주소가 cache를 비운 뒤 404다. 콘텐츠 폴더의 파일 수는 되돌리기 전과 같다. |
