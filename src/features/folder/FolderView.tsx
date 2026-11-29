import { getPosts } from '../../content/posts';
import type { CategoryNode, Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { FolderItems, type FolderItem } from './FolderItems';
import { FolderToolbar } from './FolderToolbar';
import '../posts/posts.css';
import './folder.css';

/**
 * Server component of the folder window (SDD 4.3.4, 5.4.3). At a top category address it draws
 * the categories as folders with post counts in tree order (FR-49); at a category address the
 * posts in chapter order as files (FR-50). A tree category with no posts draws an empty folder (FR-118).
 */
export async function FolderView({
  locale,
  node,
  category,
}: {
  locale: Locale;
  node: CategoryNode;
  category?: CategoryNode['children'][number];
}) {
  const dict = getDictionary(locale);
  const windowId = `folder:${node.key}`;
  let items: FolderItem[];
  if (category) {
    const posts = (await getPosts(locale))
      .filter((p) => p.parent === node.key && p.category === category.key)
      .sort((a, b) => a.order - b.order);
    items = posts.map((p) => ({ id: p.slug, kind: 'post', name: p.title, href: p.path }));
  } else {
    items = node.children.map((c) => ({
      id: c.key,
      kind: 'folder',
      name: c.label,
      sub: dict.count.posts(c.count),
      href: c.path,
    }));
  }

  return (
    <div className="folder">
      <FolderToolbar
        crumbs={category ? [node.label, category.label] : [node.label]}
        up={category ? { href: node.path, title: node.label } : null}
        windowId={windowId}
      />
      <FolderItems items={items} windowId={windowId} empty={dict.folder.empty} />
    </div>
  );
}
