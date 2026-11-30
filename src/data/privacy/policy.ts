import type { Locale } from '../../content/types';
import { SITE } from '../site';

/** Last updated date shown at the top of the privacy policy (FR-254). */
export const PRIVACY_UPDATED = '2026-11-30';

export type PolicySection = {
  id: string;
  heading: string;
  paragraphs: string[];
  /** Inserts the generated collected-data table after the paragraphs (FR-251). */
  includeTable?: boolean;
  /** Inserts the Google Ads Settings link after the paragraphs (FR-252). */
  includeAdsLink?: boolean;
  /** Inserts the button that clears the stored consent choice (FR-261). */
  includeResetConsent?: boolean;
};

export type PrivacyPolicyDoc = {
  title: string;
  updatedLabel: string;
  tableHeaders: { tool: string; data: string; where: string; purpose: string; consent: string };
  adsLinkLabel: string;
  /** Button in the cookies section that clears the stored choice (FR-261). */
  resetConsentLabel: string;
  sections: PolicySection[];
};

export const privacyPolicy: Record<Locale, PrivacyPolicyDoc> = {
  kr: {
    title: '개인정보처리방침',
    updatedLabel: '마지막으로 고친 날짜',
    tableHeaders: {
      tool: '도구',
      data: '받거나 저장하는 것',
      where: '어디에',
      purpose: '목적',
      consent: '동의',
    },
    adsLinkLabel: 'Google 광고 설정 (https://www.google.com/settings/ads)',
    resetConsentLabel: '동의 다시 선택',
    sections: [
      {
        id: 'collected',
        heading: '1. 수집 항목',
        paragraphs: [
          '이 사이트는 회원 가입이나 로그인 기능이 없으며, 자체 서버에 방문자 개인정보를 저장하지 않습니다. 다만 화면 설정 유지, 접속 전달, 방문 통계, 광고, 댓글, 코드 실행을 위해 아래 표의 항목이 처리됩니다.',
        ],
        includeTable: true,
      },
      {
        id: 'purpose',
        heading: '2. 수집 목적',
        paragraphs: [
          '화면 모드·읽은 공지·동의 선택은 방문자가 고른 화면 상태를 유지하기 위해 브라우저에만 저장합니다. Cloudflare는 요청 전달과 공격 차단을 위해 접속 정보를 처리합니다.',
          '동의한 방문자에 한해 Google Analytics 4로 블로그 운영 개선과 방문 통계를 집계하고, Google AdSense로 광고를 제공합니다. 댓글은 giscus와 GitHub를 통해 게시하며, 플레이그라운드의 C·C++ 코드는 Compiler Explorer(godbolt.org)에서 컴파일하고 실행합니다.',
        ],
      },
      {
        id: 'retention',
        heading: '3. 보유 기간과 파기',
        paragraphs: [
          '이 사이트 서버는 요청 단위 기록을 남기지 않으므로 자체 서버에서 보유하거나 파기할 방문자 기록이 없습니다.',
          '브라우저의 localStorage·sessionStorage 값은 방문자가 브라우저 데이터를 지울 때까지 남습니다. Google Analytics 4의 자료 보유 기간은 14개월이며, 쿠키(_ga, _ga_<측정 ID>)의 기본 만료 기간은 2년입니다. 그 밖의 외부 서비스 보유 기간은 각 업체의 정책을 따릅니다.',
        ],
      },
      {
        id: 'third-parties',
        heading: '4. 정보를 받는 제3자',
        paragraphs: [
          'Google을 포함한 제3자는 쿠키를 사용하여 방문자의 이전 방문 기록을 바탕으로 광고를 게재할 수 있습니다. Google의 광고 쿠키 사용으로 Google과 파트너는 방문자의 이 사이트 및 인터넷의 다른 사이트 방문을 바탕으로 광고를 제공할 수 있습니다. 맞춤 광고는 아래 Google 광고 설정 페이지에서 끌 수 있습니다.',
          '댓글 기능은 giscus와 GitHub Discussions를 거칩니다. 댓글을 쓰기 위해 GitHub에 로그인하면 그 브라우저의 localStorage에 로그인 세션(giscus-session)이 남으며, 작성한 댓글과 GitHub 계정 정보는 GitHub에 저장됩니다.',
        ],
        includeAdsLink: true,
      },
      {
        id: 'processors',
        heading: '5. 처리를 맡긴 업체(위탁)',
        paragraphs: [
          '사이트 전달과 쿠키 없는 집계는 Cloudflare, 방문 통계와 광고는 Google LLC, 댓글 저장은 GitHub Inc., 플레이그라운드 C·C++ 실행은 Compiler Explorer(godbolt.org)의 인프라를 이용합니다.',
        ],
      },
      {
        id: 'cookies',
        heading: '6. 자동 수집 장치(쿠키 등)와 거부 방법',
        paragraphs: [
          '이 사이트는 동의한 방문자에게만 Google Analytics 4와 Google AdSense 쿠키를 사용합니다. 동의를 거부하거나 아직 선택하지 않은 방문자에게는 해당 script를 불러오지 않으며 광고·분석 쿠키를 쓰지 않습니다.',
          '브라우저 설정에서 쿠키 저장을 거부하거나 이미 저장된 쿠키와 사이트 데이터를 언제든 삭제할 수 있습니다.',
        ],
        includeResetConsent: true,
      },
      {
        id: 'transfers',
        heading: '7. 국외 이전',
        paragraphs: [
          'Cloudflare, Google LLC, GitHub Inc., Compiler Explorer의 서버는 대한민국 밖에 위치할 수 있으며, 방문자가 해당 기능을 이용하거나 동의할 때 관련 데이터가 국외 서버로 전송·처리될 수 있습니다.',
        ],
      },
      {
        id: 'rights',
        heading: '8. 방문자의 권리와 행사 방법',
        paragraphs: [
          '방문자는 언제든 동의 선택을 바꾸거나 브라우저의 쿠키·저장소를 삭제할 수 있습니다. GitHub 댓글의 수정·삭제는 GitHub 계정으로 직접 할 수 있으며, 그 밖의 문의는 아래 연락처로 요청할 수 있습니다.',
        ],
      },
      {
        id: 'consent-storage',
        heading: '9. 동의 선택의 저장',
        paragraphs: [
          '개인정보 동의 선택(수락 또는 거부와 선택한 날짜)은 서버로 전송되지 않고 방문자 기기의 브라우저 localStorage에만 저장됩니다. 브라우저 데이터를 지우기 전까지 남으며, 거부 선택은 1년이 지나면 다시 묻습니다.',
        ],
      },
      {
        id: 'contact',
        heading: '10. 책임자와 연락처',
        paragraphs: [
          `운영자: ${SITE.name} (seren-wib)`,
          `이메일: ${SITE.contactEmail}`,
        ],
      },
    ],
  },
  en: {
    title: 'Privacy policy',
    updatedLabel: 'Last updated',
    tableHeaders: {
      tool: 'Tool',
      data: 'Data collected or stored',
      where: 'Where',
      purpose: 'Purpose',
      consent: 'Consent',
    },
    adsLinkLabel: 'Google Ads Settings (https://www.google.com/settings/ads)',
    resetConsentLabel: 'Choose consent again',
    sections: [
      {
        id: 'collected',
        heading: '1. Data collected',
        paragraphs: [
          'This site has no user accounts and stores no visitor personal data on its own servers. The table below lists every tool that stores data in your browser or receives requests when you use the site.',
        ],
        includeTable: true,
      },
      {
        id: 'purpose',
        heading: '2. Purpose of collection',
        paragraphs: [
          'Display mode, read notice state and your consent choice are kept in your browser so the interface stays as you set it. Cloudflare processes connection metadata to deliver pages and block abuse.',
          'Only when you accept consent, Google Analytics 4 measures site traffic and Google AdSense serves ads. Comments are hosted through giscus and GitHub Discussions, and C/C++ playground snippets are compiled and run by Compiler Explorer (godbolt.org).',
        ],
      },
      {
        id: 'retention',
        heading: '3. Retention and deletion',
        paragraphs: [
          'The site server keeps no per-request access logs, so no visitor logs are retained on the origin.',
          'Values stored in localStorage and sessionStorage remain until you clear browser data. Google Analytics 4 event data retention is set to 14 months and its cookies (_ga, _ga_<measurement ID>) default to 2 years. Other third-party services follow their own retention policies.',
        ],
      },
      {
        id: 'third-parties',
        heading: '4. Third parties receiving data',
        paragraphs: [
          'Third-party vendors, including Google, use cookies to serve ads based on a visitor’s prior visits to this site or other websites. Google’s use of advertising cookies enables it and its partners to serve ads to visitors based on their visit to this site and other sites on the internet. You may opt out of personalized advertising in Google Ads Settings below.',
          'Comments are powered by giscus and GitHub Discussions. If you sign in with GitHub to post a comment, a login session (giscus-session) is stored in your browser’s localStorage, and your comment text and GitHub account are handled by GitHub.',
        ],
        includeAdsLink: true,
      },
      {
        id: 'processors',
        heading: '5. Service providers (processors)',
        paragraphs: [
          'Content delivery and cookie-free analytics are provided by Cloudflare, consented analytics and ads by Google LLC, comment hosting by GitHub Inc., and C/C++ playground execution by Compiler Explorer (godbolt.org).',
        ],
      },
      {
        id: 'cookies',
        heading: '6. Cookies and how to refuse them',
        paragraphs: [
          'Google Analytics 4 and Google AdSense cookies are used only after you accept consent. If you have not accepted or have rejected consent, neither script is loaded and no analytics or ad cookies are set.',
          'You can also block or delete cookies and site storage at any time in your browser settings.',
        ],
        includeResetConsent: true,
      },
      {
        id: 'transfers',
        heading: '7. International transfers',
        paragraphs: [
          'Servers operated by Cloudflare, Google LLC, GitHub Inc. and Compiler Explorer may be located outside your country, and data processed by those services may be transferred internationally.',
        ],
      },
      {
        id: 'rights',
        heading: '8. Visitor rights and how to exercise them',
        paragraphs: [
          'You may change your consent choice or clear cookies and browser storage at any time. Comments can be edited or deleted directly through your GitHub account, and any other inquiry can be sent to the contact below.',
        ],
      },
      {
        id: 'consent-storage',
        heading: '9. Storage of your consent choice',
        paragraphs: [
          'Your consent choice (accepted or rejected, together with the date) is stored only in your browser’s localStorage and is never sent to this site’s server. It remains until you clear browser data; a rejection is asked again after one year.',
        ],
      },
      {
        id: 'contact',
        heading: '10. Controller and contact',
        paragraphs: [
          `Operator: ${SITE.name} (seren-wib)`,
          `Email: ${SITE.contactEmail}`,
        ],
      },
    ],
  },
};
