import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { _contentDir, _naturalCompare, getPosts } from './posts';
import { ContentCheckError, type CategoryNode, type Locale } from './types';

type TreeFile = {
  parents: Record<string, { label: Record<Locale, string>; children: string[] }>;
  labels: Record<string, string>;
};

const FILE = 'category-tree.json';

async function readTree(): Promise<TreeFile> {
  let raw: string;
  try {
    raw = await readFile(path.join(_contentDir(), FILE), 'utf8');
  } catch {
    throw new ContentCheckError([{ file: FILE, message: 'the category tree file is missing' }]);
  }
  try {
    const tree = JSON.parse(raw) as TreeFile;
    if (typeof tree.parents !== 'object' || tree.parents === null) throw new Error('no parents');
    return { parents: tree.parents, labels: tree.labels ?? {} };
  } catch (error) {
    throw new ContentCheckError([{ file: FILE, message: `not a category tree: ${(error as Error).message}` }]);
  }
}

// Tree order first, then folders the tree does not name, by name (SDD 4.7.4). Tree categories stay with 0 posts (FR-118).
export async function getTree(locale: Locale): Promise<CategoryNode[]> {
  const [tree, posts] = await Promise.all([readTree(), getPosts(locale)]);
  const count = new Map<string, number>();
  const folders = new Map<string, Set<string>>();
  for (const post of posts) {
    const key = `${post.parent}/${post.category}`;
    count.set(key, (count.get(key) ?? 0) + 1);
    folders.set(post.parent, (folders.get(post.parent) ?? new Set()).add(post.category));
  }
  const extra = (known: string[], found: Iterable<string> = []) =>
    [...found].filter((k) => !known.includes(k)).sort(_naturalCompare);

  const parentKeys = Object.keys(tree.parents);
  return [...parentKeys, ...extra(parentKeys, folders.keys())].map((parent) => {
    const entry = tree.parents[parent];
    const childKeys = entry?.children ?? [];
    const children = [...childKeys, ...extra(childKeys, folders.get(parent))].map((key) => ({
      key,
      label: tree.labels[key] ?? key,
      count: count.get(`${parent}/${key}`) ?? 0,
      path: `/${locale}/blog/${parent}/${key}/`,
    }));
    return {
      key: parent,
      label: entry?.label?.[locale] ?? parent,
      count: children.reduce((sum, c) => sum + c.count, 0),
      path: `/${locale}/blog/${parent}/`,
      children,
    };
  });
}
