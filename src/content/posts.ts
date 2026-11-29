import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseFrontmatter } from './frontmatter';
import { ContentCheckError, LOCALES, type ContentError, type Locale, type Post, type PostMeta } from './types';

const STUDY_PARENT = 'cs-fundamentals';

type Loaded = { posts: Record<Locale, Post[]>; errors: ContentError[] };

// One read per content folder for the whole build (SDD 4.7.2).
const loaded = new Map<string, Promise<Loaded>>();

export function _contentDir(): string {
  const dir = process.env.CONTENT_DIR;
  if (!dir) throw new Error('CONTENT_DIR is not set. Point it at the content folder (tests: tests/fixtures/content).');
  return path.resolve(dir);
}

export async function _walk(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await _walk(full)));
    else if (entry.name.endsWith('.mdx')) files.push(full);
  }
  return files.sort();
}

// 'blog/<locale>/<parent>/<category>/<file>.mdx' (FR-135).
export function _parsePath(file: string): { locale: Locale; parent: string; category: string; slug: string } | null {
  const parts = file.split('/');
  if (parts.length !== 5 || parts[0] !== 'blog' || !parts[4].endsWith('.mdx')) return null;
  const [, locale, parent, category, name] = parts;
  if (!LOCALES.includes(locale as Locale)) return null;
  return { locale: locale as Locale, parent, category, slug: name.slice(0, -'.mdx'.length) };
}

// ch2 before ch10 (FR-46).
const collator = new Intl.Collator('en', { numeric: true });
export const _naturalCompare = (a: string, b: string) => collator.compare(a, b);

const newestFirst = (a: Post, b: Post) => (a.date === b.date ? (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) : a.date < b.date ? 1 : -1);

async function load(dir: string): Promise<Loaded> {
  const errors: ContentError[] = [];
  const drafts = { kr: [], en: [] } as Record<Locale, Post[]>;
  const published = { kr: [], en: [] } as Record<Locale, Post[]>;
  for (const locale of LOCALES) {
    const seen = new Map<string, string>();
    for (const full of await _walk(path.join(dir, 'blog', locale))) {
      const file = path.relative(dir, full).split(path.sep).join('/');
      const where = _parsePath(file);
      if (!where) {
        errors.push({ file, message: 'a post must sit at blog/<locale>/<parent>/<category>/<file>.mdx' });
        continue;
      }
      const twin = seen.get(where.slug);
      if (twin) errors.push({ file, message: `duplicate slug "${where.slug}" in ${locale}: ${twin} and ${file}` });
      else seen.set(where.slug, file);
      let parsed;
      try {
        parsed = parseFrontmatter(await readFile(full, 'utf8'), file);
      } catch (error) {
        if (!(error instanceof ContentCheckError)) throw error;
        errors.push(...error.errors);
        continue;
      }
      const { data, body } = parsed;
      const study = where.parent === STUDY_PARENT;
      const post: Post = {
        path: `/${locale}/blog/${where.parent}/${where.category}/${where.slug}/`,
        slug: where.slug,
        parent: where.parent,
        category: where.category,
        title: data.title,
        date: data.date,
        lastmod: data.lastmod,
        level: study ? null : data.level,
        study,
        aiGenerated: data.aiGenerated,
        hasTranslation: false,
        order: 0,
        locale,
        tags: data.tags,
        summary: data.summary,
        filePath: file,
        body,
      };
      (data.draft ? drafts : published)[locale].push(post);
    }
  }
  for (const locale of LOCALES) {
    const other = new Set(published[locale === 'kr' ? 'en' : 'kr'].map((p) => p.slug));
    const byCategory = new Map<string, Post[]>();
    for (const post of published[locale]) {
      post.hasTranslation = other.has(post.slug);
      const key = `${post.parent}/${post.category}`;
      byCategory.set(key, [...(byCategory.get(key) ?? []), post]);
    }
    for (const posts of byCategory.values()) {
      posts.sort((a, b) => _naturalCompare(a.slug, b.slug)).forEach((post, i) => (post.order = i + 1));
    }
    published[locale].sort(newestFirst);
  }
  return { posts: published, errors };
}

// Published posts of both locales and every error found on the way. Does not throw on content errors.
// The content check (scripts/check-content.ts) reads through this; everything else goes through getPosts.
export function loadPosts(): Promise<Loaded> {
  const dir = _contentDir();
  let entry = loaded.get(dir);
  if (!entry) {
    entry = load(dir);
    loaded.set(dir, entry);
  }
  return entry;
}

export async function getPosts(locale: Locale): Promise<Post[]> {
  const { posts, errors } = await loadPosts();
  if (errors.length) throw new ContentCheckError(errors);
  return posts[locale];
}

export async function getPost(locale: Locale, parent: string, category: string, slug: string): Promise<Post | null> {
  const posts = await getPosts(locale);
  return posts.find((p) => p.parent === parent && p.category === category && p.slug === slug) ?? null;
}

export async function getNeighbors(post: Post): Promise<{ prev: PostMeta | null; next: PostMeta | null }> {
  const chapter = (await getPosts(post.locale))
    .filter((p) => p.parent === post.parent && p.category === post.category)
    .sort((a, b) => a.order - b.order);
  const i = chapter.findIndex((p) => p.slug === post.slug);
  return {
    prev: i > 0 ? toMeta(chapter[i - 1]) : null,
    next: i >= 0 && i < chapter.length - 1 ? toMeta(chapter[i + 1]) : null,
  };
}

export function toMeta(post: Post): PostMeta {
  const { path, slug, parent, category, title, date, lastmod, level, study, aiGenerated, hasTranslation, order } = post;
  return { path, slug, parent, category, title, date, lastmod, level, study, aiGenerated, hasTranslation, order };
}
