import type { Locale } from '../../content/types';

/** One row of the collected-data table (SRS 6.4, SDD 4.10.11, 5.6.10, DR-17, FR-251). */
export type CollectedItem = {
  id: string;
  tool: Record<Locale, string>;
  data: Record<Locale, string>;
  where: Record<Locale, string>;
  purpose: Record<Locale, string>;
  consent: 'none' | 'required';
  consentNote: Record<Locale, string>;
  /** External CSP origins used by this tool, checked by `scripts/check-collected.ts`. */
  origins: string[];
};

export const collected: readonly CollectedItem[] = [
  {
    id: 'site-display',
    tool: { kr: '이 사이트 (화면 설정)', en: 'This site (display settings)' },
    data: {
      kr: '화면 모드, 부팅 화면을 봤는지, 읽은 공지 id, 동의 선택(수락이나 거부와 그 날짜)',
      en: 'Display mode, boot screen seen flag, read notice ids, consent choice and date',
    },
    where: {
      kr: '방문자 브라우저의 localStorage, sessionStorage',
      en: "Visitor's browser localStorage and sessionStorage",
    },
    purpose: {
      kr: '화면을 방문자가 맞춘 대로 보여주기',
      en: 'Keep display preferences and interface state on this device',
    },
    consent: 'none',
    consentNote: {
      kr: '받지 않는다. 방문자를 가리는 정보가 아니고 서버로 가지 않는다',
      en: 'Not required. Contains no identifying data and never leaves the browser',
    },
    origins: [],
  },
  {
    id: 'site-server',
    tool: { kr: '이 사이트 (서버)', en: 'This site (server)' },
    data: {
      kr: '없음. 블로그 Pod, Gateway, cluster network는 요청 단위 기록을 남기지 않는다',
      en: 'None. The blog Pod, Gateway and cluster network keep no per-request logs',
    },
    where: { kr: '해당 없음', en: 'Not applicable' },
    purpose: { kr: '해당 없음', en: 'Not applicable' },
    consent: 'none',
    consentNote: { kr: '해당 없음', en: 'Not applicable' },
    origins: [],
  },
  {
    id: 'cloudflare-cdn',
    tool: { kr: 'Cloudflare (CDN, Tunnel)', en: 'Cloudflare (CDN, Tunnel)' },
    data: { kr: '접속 주소(IP), 요청 헤더', en: 'IP address, request headers' },
    where: { kr: 'Cloudflare의 서버', en: 'Cloudflare servers' },
    purpose: { kr: '요청을 받아 전달하고 공격을 막기', en: 'Deliver responses and mitigate abuse' },
    consent: 'none',
    consentNote: { kr: '받지 않는다. 접속에 꼭 필요하다', en: 'Not required. Strictly necessary to serve the site' },
    origins: [],
  },
  {
    id: 'cloudflare-analytics',
    tool: { kr: 'Cloudflare Web Analytics', en: 'Cloudflare Web Analytics' },
    data: {
      kr: '조회한 주소, 유입 경로의 집계. 쿠키와 브라우저 저장소를 쓰지 않는다',
      en: 'Aggregated page views and referrers without cookies or browser storage',
    },
    where: { kr: 'Cloudflare의 서버', en: 'Cloudflare servers' },
    purpose: { kr: '어느 글이 얼마나 읽히는지 보기', en: 'Measure aggregate readership across posts' },
    consent: 'none',
    consentNote: { kr: '받지 않는다. 쿠키를 쓰지 않는 집계다', en: 'Not required. Cookie-free aggregate measurement' },
    origins: ['https://static.cloudflareinsights.com', 'https://cloudflareinsights.com'],
  },
  {
    id: 'ga4',
    tool: { kr: 'Google Analytics 4', en: 'Google Analytics 4' },
    data: {
      kr: '기기·브라우저 종류, 화면 해상도, 나라(IP 어림), 유입 경로, 머문 시간, 화면 조회, 글 본문 90% 스크롤, 바깥 링크 클릭, 사이트 검색과 검색어, 파일 받기, 양식 사용, 재방문 여부 및 쿠키(_ga, _ga_<측정 ID>)',
      en: 'Device and browser type, screen resolution, approximate country, referrer, engagement time, page views, 90% post scroll, outbound clicks, site search queries, file downloads, form interactions, returning visits and cookies (_ga, _ga_<measurement ID>)',
    },
    where: {
      kr: '방문자 브라우저의 쿠키(이 사이트 도메인), Google의 서버',
      en: "Visitor's browser cookies (first-party) and Google servers",
    },
    purpose: { kr: '블로그 운영 개선과 방문 통계', en: 'Site operation improvements and visit statistics' },
    consent: 'required',
    consentNote: {
      kr: '받는다. 수락하지 않으면 부르지 않는다',
      en: 'Required. Not loaded unless the visitor accepts',
    },
    origins: ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.google.com'],
  },
  {
    id: 'adsense',
    tool: { kr: 'Google AdSense', en: 'Google AdSense' },
    data: {
      kr: '광고 쿠키. Google과 광고 협력사가 이전 방문을 바탕으로 광고를 내는 데 쓴다',
      en: 'Advertising cookies used by Google and its partners to serve ads based on prior visits',
    },
    where: {
      kr: '방문자 브라우저의 쿠키, Google의 서버',
      en: "Visitor's browser cookies and Google servers",
    },
    purpose: { kr: '광고', en: 'Advertising' },
    consent: 'required',
    consentNote: {
      kr: '받는다. 수락하지 않으면 광고 단위를 그리지 않고 광고 script를 부르지 않는다',
      en: 'Required. Neither the ad slot nor the ad script is loaded unless the visitor accepts',
    },
    origins: ['https://pagead2.googlesyndication.com'],
  },
  {
    id: 'giscus',
    tool: { kr: 'giscus, GitHub', en: 'giscus, GitHub' },
    data: {
      kr: '댓글을 쓰려고 GitHub에 로그인한 방문자의 로그인 세션(giscus-session), 댓글 내용, GitHub 계정',
      en: 'Login session (giscus-session) for visitors who sign in with GitHub to comment, comment text and GitHub account',
    },
    where: {
      kr: '방문자 브라우저의 localStorage, giscus와 GitHub의 서버',
      en: "Visitor's browser localStorage, giscus and GitHub servers",
    },
    purpose: { kr: '댓글', en: 'Comments' },
    consent: 'none',
    consentNote: {
      kr: '받지 않는다. 방문자가 직접 로그인해야 생기고 댓글 쓰기에 필요한 저장이다',
      en: 'Not required. Created only when a visitor signs in to post a comment',
    },
    origins: ['https://giscus.app'],
  },
  {
    id: 'godbolt',
    tool: { kr: 'Compiler Explorer', en: 'Compiler Explorer' },
    data: { kr: '방문자가 플레이그라운드에 쓴 C, C++ 코드', en: 'C and C++ source code entered in the playground' },
    where: { kr: 'godbolt.org의 서버', en: 'godbolt.org servers' },
    purpose: { kr: '코드 컴파일과 실행', en: 'Compile and run C and C++ snippets' },
    consent: 'none',
    consentNote: {
      kr: '받지 않는다. 실행 전에 화면이 전송 사실을 알린다',
      en: 'Not required. The playground displays a notice before sending code',
    },
    origins: ['https://godbolt.org'],
  },
];
