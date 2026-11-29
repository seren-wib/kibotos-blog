import type { Locale } from '../content/types';

/**
 * The profile window's content per language (SDD 4.6.3). Public values only; they come from the
 * old blog's author page (seren-wib/vercel-blog `data/authors`), which seren-wib/profile-sync writes.
 */
export type Profile = {
  name: string;
  role: string;
  /** Paragraphs of the intro tab. */
  intro: string[];
  interests: { title: string; text: string }[];
  skills: string[];
  /** Contact tab links (FR-96). `email` is the bare address; `rss` is this language's full feed. */
  contact: { github: string; linkedin: string; email: string; rss: string };
};

const LINKS = {
  github: 'https://github.com/seren-wib',
  linkedin: 'https://www.linkedin.com/in/seren-wib/',
  email: 'smeteor0213@gmail.com',
};

const SKILLS = ['AI Agents', 'Back-End Web Development', 'Cloud Computing', 'DevOps'];

export const profile: Record<Locale, Profile> = {
  kr: {
    name: 'seren-wib',
    role: '충북대학교 소프트웨어학부',
    intro: [
      '충북대학교 소프트웨어학부 3학년이에요. 요즘은 직접 구성한 인프라에서 서비스를 운영하는 일과, 반복 작업을 AI 에이전트가 맡는 작업 흐름을 만드는 데 관심이 많아요.',
      '만든 것과 기여한 오픈소스, 그리고 만든 과정은 이 블로그에 정리해 두었어요.',
      '2027년 9월까지 학교 홍보대사로 활동해요. 2027년 7월부터 백엔드·AI 인턴, 2028년 2월 졸업 후 신입 포지션을 찾고 있어요.',
      'AI 에이전트 세팅, 자동화 스크립트, 개발 환경 구성 같은 원격 파트타임 일도 받아요. LinkedIn이나 이메일로 연락 주세요.',
    ],
    interests: [
      { title: '인프라 구현', text: '학교 PC 세 대를 스위치로 묶은 k3s bare-metal 클러스터와 학생 배포 플랫폼(AI 우왕톤), 집에서 돌리는 셀프 호스팅 서버' },
      { title: '웹 서비스 전 구간', text: 'Cloudflare Workers 위 OIDC 계정 센터와 결제 API(Hono, Drizzle, Postgres), Astro 프론트엔드' },
      { title: 'AI 자동화', text: '세 에이전트의 설정·훅·메모리를 한 레포로 묶어 Windows와 macOS에서 같이 쓰고, 반복 작업을 스킬로 정리' },
      { title: '오픈소스', text: 'nestjs/nest 등 PR 머지 3건' },
      { title: '게임 제작', text: 'Unity 2D 스토리 어드벤처 Vane 프로토타입' },
      { title: '컴퓨터공학 기초', text: '이 블로그의 장별 수업 노트' },
    ],
    skills: SKILLS,
    contact: { ...LINKS, rss: '/feed.xml' },
  },
  en: {
    name: 'seren-wib',
    role: 'Software Undergraduate',
    intro: [
      "I'm a third-year Software major at Chungbuk National University in Korea. Lately I'm into running services on infrastructure I set up myself, and building workflows where AI agents take over repetitive work.",
      "What I've built and contributed to, and how I built it, is on this blog, in Korean and English.",
      "I'm a student ambassador for my university until September 2027. From July 2027 I'm open to backend and AI internships, and to new-grad roles after I graduate in February 2028.",
      'I also take remote part-time work: AI agent setup, automation scripts and dev environments. Reach me on LinkedIn or by email.',
    ],
    interests: [
      { title: 'Infrastructure', text: 'a bare-metal k3s cluster of three school lab PCs wired through a switch for a student project hosting platform (AI Woowangthon), and a self-hosted home server' },
      { title: 'Web services end to end', text: 'an OIDC account center and payments API on Cloudflare Workers (Hono, Drizzle, Postgres) with Astro front ends' },
      { title: 'AI automation', text: 'the config, hooks and memory of three agents kept in one repo shared across Windows and macOS, with repetitive work turned into skills' },
      { title: 'Open source', text: '3 merged pull requests, including nestjs/nest' },
      { title: 'Game development', text: 'Vane, a 2D story adventure in Unity (prototype)' },
      { title: 'Computer science fundamentals', text: 'course notes written up chapter by chapter on this blog' },
    ],
    skills: SKILLS,
    contact: { ...LINKS, rss: '/en/feed.xml' },
  },
};
