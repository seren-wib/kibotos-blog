import type { Frontmatter } from './frontmatter';

export type { Frontmatter };

export type Locale = 'kr' | 'en';

export const LOCALES: readonly Locale[] = ['kr', 'en'];

// A post as the list screens see it (SDD 4.3.1). No body.
export type PostMeta = {
  path: string;
  slug: string;
  parent: string;
  category: string;
  title: string;
  date: string;
  lastmod: string | null;
  level: 1 | 2 | 3 | null;
  study: boolean;
  aiGenerated: boolean;
  hasTranslation: boolean;
  order: number;
};

export type Post = PostMeta & {
  locale: Locale;
  tags: string[];
  summary: string;
  // Relative to CONTENT_DIR, with forward slashes: 'blog/kr/dev/git/branch-basics.mdx'.
  filePath: string;
  // The mdx source after the frontmatter. Frontmatter lines are kept as blank lines so positions match the file.
  body: string;
};

export type Heading = { id: string; text: string; depth: number };

export type GlossaryTerm = {
  slug: string;
  term: string;
  letter: string;
  categories: string[];
  ko: string;
  en: string;
};

export type CategoryNode = {
  key: string;
  label: string;
  count: number;
  path: string;
  children: { key: string; label: string; count: number; path: string }[];
};

export type NoticeType = 'maintenance' | 'update';

export type NoticeFrontmatter = {
  title: string;
  date: string;
  type: NoticeType;
  start: string | null;
  end: string | null;
};

export type Notice = NoticeFrontmatter & {
  id: string;
  html: string;
};

export type ContentError = { file: string; line?: number; message: string };

export const formatError = (e: ContentError) => `${e.file}${e.line ? `:${e.line}` : ''} ${e.message}`;

// Thrown when content fails a check. Holds every error found, not only the first (SDD 4.7.6).
export class ContentCheckError extends Error {
  readonly errors: ContentError[];

  constructor(errors: ContentError[]) {
    super(errors.map(formatError).join('\n'));
    this.name = 'ContentCheckError';
    this.errors = errors;
  }
}
