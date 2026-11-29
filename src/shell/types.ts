import type { CategoryNode, Locale, PostMeta } from '../content/types';

export type { ThemeMode } from './theme';

/** A feed address the RSS window lists (FR-92). */
export type FeedRef = { id: string; label: string; url: string; locale: Locale; tag?: string };

/** A notice in the shell data (FR-143, FR-197). */
export type NoticeRef = { id: string; title: string; date: string };

/** What the shell gets once per language at build time (SDD 4.2.1). */
export type ShellData = {
  locale: Locale;
  tree: CategoryNode[];
  latest: PostMeta[];
  totalPosts: number;
  glossaryCounts: Record<string, number>;
  feeds: FeedRef[];
  notices: NoticeRef[];
};
