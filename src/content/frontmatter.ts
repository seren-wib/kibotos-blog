import 'server-only';
import matter from 'gray-matter';
import { z } from 'zod';
import { ContentCheckError } from './types';

// YAML reads an unquoted 2026-11-30 as a Date. Both forms become 'YYYY-MM-DD'.
const day = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.iso.date());

// The eight frontmatter values (SDD 6.1, FR-136).
export const frontmatterSchema = z.object({
  title: z.string().min(1),
  date: day,
  lastmod: day.nullish().transform((v) => v ?? null),
  tags: z.array(z.string()).default([]),
  summary: z.string().default(''),
  draft: z.boolean().default(false),
  level: z
    .union([z.literal(1), z.literal(2), z.literal(3)])
    .nullish()
    .transform((v) => v ?? null),
  aiGenerated: z.boolean().default(false),
});

export type Frontmatter = z.output<typeof frontmatterSchema>;

export function parseFrontmatter(raw: string, file: string): { data: Frontmatter; body: string } {
  let parsed: matter.GrayMatterFile<string>;
  try {
    // Empty options turn off gray-matter's cache, which would share one result object between equal inputs.
    parsed = matter(raw, {});
  } catch (error) {
    throw new ContentCheckError([{ file, line: 1, message: `frontmatter is not valid YAML: ${(error as Error).message}` }]);
  }
  const result = frontmatterSchema.safeParse(parsed.data);
  if (!result.success) {
    throw new ContentCheckError(
      result.error.issues.map((issue) => {
        const key = issue.path.join('.');
        const value = parsed.data[key];
        return {
          file,
          message: `frontmatter ${key}: ${issue.message}${value === undefined ? '' : ` (got ${JSON.stringify(value)})`}`,
        };
      }),
    );
  }
  // Blank lines in place of the frontmatter, so mdx error lines are file lines.
  const offset = raw.split('\n').length - parsed.content.split('\n').length;
  return { data: result.data, body: '\n'.repeat(offset) + parsed.content };
}
