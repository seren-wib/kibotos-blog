import type { Locale } from '../content/types';
import type { Area, Rect, WindowKind, WindowSpec } from './types';

// Default places follow the UI mock: desktop icons take the left 228 px, glossary and
// categories stack on the right, latest fills the space between (SDD 7.2, 7.3).
const GAP = 16;
const ICONS = 228;
const SIDE_W = 620;
const SIDE_H = 240;

const clampRect = (r: Rect, area: Area): Rect => {
  const w = Math.min(r.w, area.w);
  const h = Math.min(r.h, area.h);
  return {
    x: Math.max(0, Math.min(r.x, area.w - w)),
    y: Math.max(0, Math.min(r.y, area.h - h)),
    w,
    h,
  };
};

const sideX = (a: Area) => Math.max(240, a.w - SIDE_W - GAP);

const latest = (a: Area): Rect => {
  const gx = sideX(a);
  return clampRect({ x: ICONS, y: GAP, w: Math.max(520, gx - ICONS - GAP), h: Math.max(400, a.h - GAP * 2) }, a);
};
const glossary = (a: Area): Rect => clampRect({ x: sideX(a), y: GAP, w: SIDE_W, h: SIDE_H }, a);
const categories = (a: Area): Rect =>
  clampRect({ x: sideX(a), y: GAP * 2 + SIDE_H, w: SIDE_W, h: Math.max(240, a.h - SIDE_H - GAP * 3) }, a);

/** A window centred a little right of the icons, as a share of the desktop area. */
const big =
  (fw: number, fh: number) =>
  (a: Area): Rect => {
    const w = Math.round(Math.max(560, a.w * fw));
    const h = Math.round(Math.max(420, (a.h - GAP * 2) * fh));
    return clampRect({ x: Math.round((a.w - w) / 2 + 60), y: GAP, w, h }, a);
  };

const dialog = (a: Area): Rect => clampRect({ x: Math.round((a.w - 460) / 2), y: Math.round(a.h / 2 - 140), w: 460, h: 280 }, a);

const fixed = (segment: string) => (locale: Locale) => `/${locale}/${segment}/`;
const none = () => null;

const SPECS: Record<WindowKind, WindowSpec> = {
  latest: { titleKey: 'window.latest', icon: 'latest', rect: latest, mainMenu: false, path: none },
  categories: { titleKey: 'window.categories', icon: 'categories', rect: categories, mainMenu: true, path: none },
  posts: { titleKey: 'window.posts', icon: 'posts', rect: big(0.62, 1), mainMenu: true, path: fixed('posts') },
  glossary: {
    titleKey: 'window.glossary',
    icon: 'glossary',
    rect: glossary,
    mainMenu: true,
    path: (locale, params) => `/${locale}/glossary/${params?.term ? `#${params.term}` : ''}`,
  },
  profile: { titleKey: 'window.profile', icon: 'profile', rect: big(0.45, 0.75), mainMenu: true, path: fixed('about') },
  playground: {
    titleKey: 'window.playground',
    icon: 'playground',
    rect: big(0.6, 0.9),
    mainMenu: true,
    path: (locale, params) => `/${locale}/playground/${params?.lang ? `${params.lang}/` : ''}`,
  },
  rss: { titleKey: 'window.rss', icon: 'rss', rect: big(0.45, 0.8), mainMenu: false, path: fixed('rss') },
  search: {
    titleKey: 'window.search',
    icon: 'search',
    rect: big(0.45, 0.85),
    mainMenu: false,
    path: (locale, params) => `/${locale}/search/?${new URLSearchParams({ q: params?.q ?? '' })}`,
  },
  folder: {
    titleKey: 'window.folder',
    icon: 'folder',
    rect: big(0.5, 0.6),
    mainMenu: false,
    path: (locale, params) =>
      params?.parent ? `/${locale}/blog/${params.parent}/${params.category ? `${params.category}/` : ''}` : null,
  },
  post: {
    titleKey: 'window.post',
    icon: 'post',
    rect: big(0.62, 1),
    mainMenu: false,
    path: (locale, params) =>
      params?.parent && params.category && params.slug
        ? `/${locale}/blog/${params.parent}/${params.category}/${params.slug}/`
        : null,
  },
  error: { titleKey: 'window.error', icon: 'error', rect: dialog, mainMenu: false, path: none },
  notices: { titleKey: 'window.notices', icon: 'notices', rect: big(0.4, 0.6), mainMenu: false, path: fixed('notices') },
  info: { titleKey: 'window.info', icon: 'info', rect: dialog, mainMenu: false, path: none },
  privacy: { titleKey: 'window.privacy', icon: 'privacy', rect: big(0.5, 0.85), mainMenu: false, path: fixed('privacy') },
};

export function windowSpec(kind: WindowKind): WindowSpec {
  return SPECS[kind];
}
