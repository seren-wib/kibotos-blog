import 'server-only';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import rehypeStringify from 'rehype-stringify';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import { z } from 'zod';
import { _contentDir } from './posts';
import { ContentCheckError, type ContentError, type Locale, type Notice, type NoticeFrontmatter } from './types';

const day = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.iso.date());
const ISO_TZ = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

const zonedDateTime = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString() : v),
  z
    .string()
    .refine((s) => ISO_TZ.test(s) && Number.isFinite(Date.parse(s)), 'must be an ISO 8601 datetime with timezone'),
);

const noticeFrontmatterSchema = z.object({
  title: z.string().min(1),
  date: day,
  type: z.enum(['maintenance', 'update']),
  start: zonedDateTime.nullish().transform((v) => v ?? null),
  end: zonedDateTime.nullish().transform((v) => v ?? null),
});

/** Validates notice frontmatter values and start/end pairing (SDD 4.10.2, 5.6.2, FR-204, FR-205). */
export function parseNoticeFrontmatter(raw: unknown, file: string): NoticeFrontmatter {
  const result = noticeFrontmatterSchema.safeParse(raw);
  if (!result.success) {
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    throw new ContentCheckError(
      result.error.issues.map((issue) => {
        const key = issue.path.join('.');
        const value = obj[key];
        return {
          file,
          message: `frontmatter ${key}: ${issue.message}${value === undefined ? '' : ` (got ${JSON.stringify(value)})`}`,
        };
      }),
    );
  }
  const { start, end } = result.data;
  if ((start === null) !== (end === null)) {
    throw new ContentCheckError([{ file, message: 'frontmatter start and end must both be set or both omitted' }]);
  }
  if (start !== null && end !== null && Date.parse(end) <= Date.parse(start)) {
    throw new ContentCheckError([{ file, message: 'frontmatter end must be after start' }]);
  }
  return result.data;
}

const processor = remark().use(remarkGfm).use(remarkRehype).use(rehypeStringify);

/** Reads, validates, and renders all notices for a locale, newest first (SDD 4.10.2, 5.6.2, FR-204, FR-205). */
export async function getNotices(locale: Locale): Promise<Notice[]> {
  const dir = path.join(_contentDir(), 'notices', locale);
  if (!existsSync(dir)) return [];

  const entries = (await readdir(dir)).filter((name) => name.endsWith('.mdx')).sort();
  const notices: Notice[] = [];
  const errors: ContentError[] = [];

  for (const name of entries) {
    const rel = `notices/${locale}/${name}`;
    const raw = await readFile(path.join(dir, name), 'utf8');
    let parsed: matter.GrayMatterFile<string>;
    try {
      parsed = matter(raw, {});
    } catch (error) {
      errors.push({ file: rel, line: 1, message: `frontmatter is not valid YAML: ${(error as Error).message}` });
      continue;
    }
    let fm: NoticeFrontmatter;
    try {
      fm = parseNoticeFrontmatter(parsed.data, rel);
    } catch (error) {
      if (error instanceof ContentCheckError) errors.push(...error.errors);
      else errors.push({ file: rel, message: (error as Error).message });
      continue;
    }
    const html = String(await processor.process(parsed.content));
    notices.push({ id: name.slice(0, -4), ...fm, html });
  }

  if (errors.length) throw new ContentCheckError(errors);
  return notices.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
