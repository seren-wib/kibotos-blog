/** The shape of the screen-string dictionaries. `kr.ts` and `en.ts` both satisfy it (SDD 5.3.1, FR-105). */
export type Dictionary = {
  /** Window titles (`windowSpec(kind).titleKey` is `window.<kind>`) and the frame buttons. */
  window: {
    latest: string;
    categories: string;
    posts: string;
    glossary: string;
    profile: string;
    playground: string;
    rss: string;
    search: string;
    folder: string;
    post: string;
    error: string;
    notices: string;
    info: string;
    privacy: string;
    minimize: string;
    maximize: string;
    restore: string;
    close: string;
    loading: string;
  };
  topBar: {
    home: string;
    search: string;
    searchPlaceholder: string;
    languages: string;
    theme: string;
  };
  language: { kr: string; en: string };
  theme: { light: string; dark: string; system: string };
  desktop: { latest: string; glossary: string; playground: string; profile: string };
  taskbar: {
    label: string;
    menu: string;
    home: string;
    posts: string;
    categories: string;
    glossary: string;
    playground: string;
    profile: string;
    notices: string;
    tray: string;
  };
  startMenu: {
    label: string;
    home: string;
    posts: string;
    categories: string;
    glossary: string;
    playground: string;
    profile: string;
    rss: string;
    notices: string;
    privacy: string;
  };
  /** Post window head and the previous and next links (SDD 7.6). */
  post: { lastmod: string; prev: string; next: string; neighbors: string };
  /** Counts (FR-188). Plural forms come from `Intl.PluralRules`. */
  count: { posts: (n: number) => string; terms: (n: number) => string };
};
