import fs from 'node:fs';
import path from 'node:path';
import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';

// The content folder lives outside the app. The spike points it at fixtures/ by default.
const CONTENT_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.CONTENT_DIR ?? 'fixtures/content');

export type PostRef = { locale: string; parent: string; category: string; slug: string };

export function listPosts(): PostRef[] {
  const root = path.join(CONTENT_DIR, 'blog');
  const out: PostRef[] = [];
  for (const locale of fs.readdirSync(root))
    for (const parent of fs.readdirSync(path.join(root, locale)))
      for (const category of fs.readdirSync(path.join(root, locale, parent)))
        for (const file of fs.readdirSync(path.join(root, locale, parent, category)))
          if (file.endsWith('.mdx')) out.push({ locale, parent, category, slug: file.slice(0, -4) });
  return out;
}

export async function loadPost(ref: PostRef) {
  const file = path.join(CONTENT_DIR, 'blog', ref.locale, ref.parent, ref.category, `${ref.slug}.mdx`);
  const raw = fs.readFileSync(file, 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  const title = /^title:\s*(.+)$/m.exec(m?.[1] ?? '')?.[1] ?? ref.slug;
  const { default: Body } = await evaluate(raw.slice(m?.[0].length ?? 0), runtime as never);
  return { title, Body };
}

export const href = (r: PostRef) => `/${r.locale}/blog/${r.parent}/${r.category}/${r.slug}/`;

export type CategoryRef = { locale: string; parent: string; category: string };

export function listCategories(): CategoryRef[] {
  const seen = new Map<string, CategoryRef>();
  for (const p of listPosts()) seen.set(`${p.locale}/${p.parent}/${p.category}`, { locale: p.locale, parent: p.parent, category: p.category });
  return [...seen.values()];
}

export const categoryHref = (c: CategoryRef) => `/${c.locale}/blog/${c.parent}/${c.category}/`;
