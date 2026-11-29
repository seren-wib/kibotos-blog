'use client';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { FolderItems } from './FolderItems';
import { FolderToolbar } from './FolderToolbar';
import '../posts/posts.css';
import './folder.css';

/** Categories window (client window, SDD 4.3.4): the 4 top categories as folders (FR-48). */
export function CategoriesWindow() {
  const { tree } = useShellData();
  const dict = useDictionary();
  const items = tree.slice(0, 4).map((node) => ({
    id: node.key,
    kind: 'folder' as const,
    name: node.label,
    sub: dict.count.posts(node.count),
    href: node.path,
  }));
  return (
    <div className="folder">
      <FolderToolbar crumbs={[dict.window.categories]} up={null} />
      <FolderItems items={items} empty={dict.folder.empty} />
    </div>
  );
}
