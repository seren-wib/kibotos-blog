# kibotos-blog 설치 계획서 (SIP)

작성일 2026-11-29. kibotos.dev 새 블로그를 각 환경에 올리고 거기서 동작을 확인하는 방법을 적는다. 환경, 배포와 DNS 전환 절차, 서비스마다 한 번 하는 설치, 설치 테스트, 호환 확인 기록을 다룬다. 차수를 나누지 않는다 (SPMP 8.1). 블로그는 seren-infra cluster의 workload 하나로 돈다: 빌드 Job이 코드와 콘텐츠를 넣은 container image를 GHCR에 올리고, seren-infra의 Image Updater와 Argo CD가 블로그 Deployment에 rollout한다 (SDD 4.9, 11). 이 문서는 블로그 쪽 설치만 적는다. 서버 OS, 원격 접속, Tunnel, cluster, Argo CD와 Image Updater, 콘텐츠 백업 실행과 그 OAuth client, 점검 Worker의 설치는 seren-infra SIP를 따른다. (2026-11-30 변경. 이전에는 노트북 서버에 Node.js, nginx, `cloudflared`를 깔고 release 폴더를 blue/green으로 바꾸는 배포였고, 장애 대비 노드와 백업 timer의 설치도 이 문서에 있었다. 이전 내용은 커밋 `301a0e7`의 이 폴더에 있다) 아직 구현 코드가 없어 이 문서의 절차는 전부 계획이고, 실제로 확인한 것은 5절의 스파이크 기록뿐이다. 이 레포는 public이라 호스트 이름, 주소, 계정 ID, 토큰 값과 cluster에서 치는 운영 명령의 세부는 적지 않고 레포 밖에 둔다. 이 문서가 확정되면 구현으로 넘어가고, 설치는 SPMP 3의 4 배포 단계에서 한다. SIP 초안의 설계 리뷰와 정합성 리뷰 뒤 정한 것은 SDD 12.1의 "SIP 리뷰 반영"과 SPMP 8.1에 적었다.

Google Docs: https://docs.google.com/document/d/1r9tPsLscWNZ7CCRKhlawuGNTiRt9_s6_bfpEFPW1_YA/edit

| 파일 | 내용 | ID |
| --- | --- | --- |
| [1-environments.md](1-environments.md) | 환경 | |
| [2-deployment.md](2-deployment.md) | 배포 절차 | |
| [3-installation.md](3-installation.md) | 설치 절차 | |
| [4-installation-test.md](4-installation-test.md) | 설치 테스트 | |
| [5-compatibility.md](5-compatibility.md) | 호환 확인 기록 | |
