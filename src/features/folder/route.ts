import 'server-only';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTree } from '../../content/tree';
import { LOCALES, type CategoryNode, type Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { pageMetadata } from '../../seo/metadata';

// Shared by the direct-entry folder pages and the intercepted `@window/(.)blog/...` pages (SDD 5.5.1).
export type FolderParams = { locale: string; parent: string; category?: string };

export type Folder = {
  locale: Locale;
  node: CategoryNode;
  category?: CategoryNode['children'][number];
  /** The folder address and the window title. */
  path: string;
  title: string;
};

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Every top category of the locale the parent layout passes (FR-118). */
export async function parentStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  return (await getTree(params.locale)).map((n) => ({ parent: n.key }));
}

/** Every category of the tree, also those with no posts (FR-118). */
export async function categoryStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  return (await getTree(params.locale)).flatMap((n) => n.children.map((c) => ({ parent: n.key, category: c.key })));
}

/** The folder of the address, or the not-found response. */
export async function folderOf(params: Promise<FolderParams>): Promise<Folder> {
  const { locale, parent, category } = await params;
  if (!isLocale(locale)) notFound();
  const node = (await getTree(locale)).find((n) => n.key === parent);
  const child = category === undefined ? undefined : node?.children.find((c) => c.key === category);
  if (!node || (category !== undefined && !child)) notFound();
  return child
    ? { locale, node, category: child, path: child.path, title: child.label }
    : { locale, node, path: node.path, title: node.label };
}

/** Title, summary, canonical and both languages of a folder page (SDD 4.8.3). */
export async function folderMetadata(params: Promise<FolderParams>): Promise<Metadata> {
  const { locale, node, category, path, title } = await folderOf(params);
  const count = getDictionary(locale).count.posts((category ?? node).count);
  return pageMetadata({
    kind: category ? 'category' : 'parent',
    locale,
    path,
    title,
    description: category ? `${node.label} > ${category.label} · ${count}` : `${node.label} · ${count}`,
    hasTranslation: true,
  });
}
