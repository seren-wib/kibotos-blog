import type { Dictionary } from './types';

const plural = new Intl.PluralRules('en');
const counted = (one: string, other: string) => (n: number) =>
  `${n} ${plural.select(n) === 'one' ? one : other}`;

export const en: Dictionary = {
  window: {
    latest: 'Latest posts',
    categories: 'Categories',
    posts: 'All posts',
    glossary: 'Glossary',
    profile: 'Profile',
    playground: 'Playground',
    rss: 'RSS feeds',
    search: 'Search results',
    folder: 'Folder',
    post: 'Post',
    error: 'Error',
    notices: 'Notices',
    info: 'Info',
    privacy: 'Privacy policy',
    minimize: 'Minimize',
    maximize: 'Maximize',
    restore: 'Restore',
    close: 'Close',
    loading: 'Loading from the server',
  },
  topBar: {
    home: 'kibotos.dev home',
    search: 'Search posts',
    searchPlaceholder: 'Search posts',
    languages: 'Languages',
    theme: 'Display mode',
  },
  language: { kr: 'Korean', en: 'English' },
  theme: { light: 'Light', dark: 'Dark', system: 'System' },
  desktop: { latest: 'Latest posts', glossary: 'Glossary', playground: 'Playground', profile: 'Profile' },
  taskbar: {
    label: 'Taskbar',
    menu: 'Menu',
    home: 'Home',
    posts: 'Posts',
    categories: 'Categories',
    glossary: 'Glossary',
    playground: 'Playground',
    profile: 'Profile',
    notices: 'Notices',
    tray: 'Date and time',
  },
  startMenu: {
    label: 'Start menu',
    home: 'Home',
    posts: 'All posts',
    categories: 'Categories',
    glossary: 'Glossary',
    playground: 'Playground',
    profile: 'Profile',
    rss: 'RSS feeds',
    notices: 'Notices',
    privacy: 'Privacy policy',
  },
  post: { lastmod: 'Updated', prev: 'Previous', next: 'Next', neighbors: 'Previous and next posts' },
  count: {
    posts: counted('post', 'posts'),
    terms: counted('term', 'terms'),
  },
};
