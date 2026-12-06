import type { ReadingFont, ReadingSize } from '../shell/reading';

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
    settings: string;
    theme: string;
  };
  language: { kr: string; en: string };
  settings: {
    language: string;
    font: string;
    size: string;
    fonts: Record<ReadingFont, string>;
    sizes: Record<ReadingSize, string>;
  };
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
  post: {
    lastmod: string;
    prev: string;
    next: string;
    neighbors: string;
    /** Table of contents (FR-59). */
    toc: string;
    /** Code block copy button and its state after a copy (FR-63). */
    copy: string;
    copied: string;
    /** Term popup button (FR-70). */
    openGlossary: string;
    /** Translation band of English posts (FR-106). */
    translated: string;
    original: string;
    /** Comment slot (FR-72). */
    comments: string;
    /** Label above the ad slot (FR-228). */
    ad: string;
  };
  /** The post table the latest and post list windows share (SDD 7.3.1, DR-7). */
  postTable: {
    title: string;
    category: string;
    level: string;
    date: string;
    loading: string;
    failed: string;
    retry: string;
    empty: string;
  };
  /** The post list window: tree and filter line (SDD 7.4). */
  postsWindow: {
    tree: string;
    allPosts: string;
    expand: string;
    level: string;
    levelAll: string;
    levelStudy: string;
    sort: string;
    newest: string;
    oldest: string;
    chapter: string;
    noMatch: string;
  };
  /** The categories and folder windows (SDD 7.5). */
  folder: { up: string; path: string; items: string; empty: string };
  /** The glossary window (SDD 7.7). */
  glossary: { find: string; sections: string; results: string; noMatch: string; loading: string; failed: string; retry: string };
  /** The search result window (SDD 7.8). */
  search: {
    heading: (query: string) => string;
    empty: string;
    tabs: string;
    posts: string;
    terms: string;
    bodyCount: (n: number) => string;
    loading: string;
    failed: string;
    retry: string;
    none: string;
    didYouMean: (word: string) => string;
    inGlossary: string;
    allPosts: string;
  };
  /** Counts (FR-188). Plural forms come from `Intl.PluralRules`. */
  count: { posts: (n: number) => string; terms: (n: number) => string };
  /** Loading pane, fetch error and the 404 dialog (SDD 7.12, FR-112 ~ FR-116). */
  states: {
    loading: string;
    failed: string;
    retry: string;
    notFound: string;
    requested: string;
    ok: string;
    posts: string;
  };
  /** The playground window and the post embeds that share its runners (SDD 7.11, FR-67). */
  playground: {
    languages: string;
    run: string;
    reset: string;
    /** Shown while C or C++ is chosen (FR-161). */
    notice: string;
    editor: string;
    result: string;
    idle: string;
    loading: string;
    running: string;
    empty: string;
    timeout: string;
    failed: (message: string) => string;
    htmlResult: string;
    sqlTitle: string;
    sortTitle: string;
    searchTitle: string;
    shuffle: string;
    step: (n: number, total: number) => string;
    phases: { build: string; sort: string };
    legend: { heap: string; compare: string; swap: string; sorted: string; array: string; shift: string; range: string; found: string; out: string };
    /** The program shown under the sort visualizer, and why its trace cannot be drawn. */
    code: string;
    problems: { noInit: string; range: string; noDone: string; mismatch: string; unsorted: string; wrongResult: string };
  };
  /** The RSS window (SDD 7.9). `all` names a full feed by its language, `tag` a tag feed. */
  rss: {
    feeds: string;
    all: (language: string) => string;
    tag: (tag: string) => string;
    copy: string;
    copied: string;
    preview: string;
    choose: string;
    loading: string;
    failed: string;
    retry: string;
    empty: string;
  };
  /** The profile window (SDD 7.10). */
  profile: {
    tabs: string;
    intro: string;
    interests: string;
    skills: string;
    contact: string;
    github: string;
    linkedin: string;
    email: string;
    rss: string;
    portfolio: string;
  };
  /** The notices window, tray bell and bubble (SDD 4.10.3, 4.10.4). */
  notices: {
    bell: string;
    bellUnread: string;
    empty: string;
    types: { maintenance: string; update: string };
  };
  /** The site info and icon properties dialogs (SDD 4.10.6, FR-214, FR-219). */
  info: {
    description: string;
    source: string;
    fonts: string;
    fontLicense: string;
    name: string;
    kind: string;
    kindWindow: string;
    kindFolder: string;
    address: string;
    posts: string;
  };
  /** Desktop and icon right-click menus (SDD 4.10.6, FR-145, FR-146). */
  contextMenu: {
    desktop: string;
    icon: string;
    refresh: string;
    sortIcons: string;
    sortName: string;
    sortDefault: string;
    showDesktop: string;
    theme: string;
    languages: string;
    notices: string;
    rss: string;
    aboutSite: string;
    open: string;
    copyLink: string;
    properties: string;
  };
  /** Consent card (SDD 7.20, FR-255, FR-256). */
  consent: {
    purpose: string;
    details: string;
    reject: string;
    accept: string;
  };
};
