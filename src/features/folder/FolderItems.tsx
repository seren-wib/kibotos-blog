'use client';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';
import { useDictionary } from '../../shell/ShellProvider';
import { useSelection } from '../../shell/useSelection';
import { useWindows } from '../../windows/useWindows';
import { windowFromPath } from '../../windows/url';
import { useFolderMove } from './useFolderMove';
import './folder.css';

/** One folder or post in a folder window. `href` is its address. */
export type FolderItem = { id: string; kind: 'folder' | 'post'; name: string; sub?: string; href: string };

const paramsOf = (href: string) => {
  const [, , parent, category, slug] = href.split('/').filter(Boolean);
  return { parent, category, slug };
};

/**
 * The item area of the categories and folder windows (SDD 7.5.2). Items are real links, so the
 * server HTML holds every address (FR-120). A click selects one item, a click on the empty area
 * clears it, a double click opens it, and at phone width one tap opens it (FR-52 ~ FR-56, FR-155).
 * Inside a folder window (`windowId`) a folder opens in the same window; otherwise in its own.
 */
export function FolderItems({ items, windowId, empty }: { items: FolderItem[]; windowId?: string; empty: string }) {
  const t = useDictionary().folder;
  const { state, open } = useWindows();
  const router = useRouter();
  const move = useFolderMove();
  const { selectedId, select, clear } = useSelection();

  const openItem = (item: FolderItem) => {
    const p = paramsOf(item.href);
    if (item.kind === 'post') open('post', { ...p, slug: p.slug ?? '', title: item.name });
    else if (windowId && windowFromPath(item.href)?.id === windowId) move(windowId, item.href, item.name);
    else open('folder', { parent: p.parent, ...(p.category && { category: p.category }), title: item.name });
  };

  const onClick = (e: MouseEvent, item: FolderItem) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (state.phone) openItem(item);
    else select(item.id);
  };

  return (
    <div className="folder-items" role="group" aria-label={t.items} data-kind={items[0]?.kind ?? 'empty'} onClick={clear}>
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          className={`folder-item folder-item-${item.kind}`}
          data-item={item.id}
          title={item.kind === 'post' ? item.name : undefined}
          data-selected={selectedId === item.id}
          onClick={(e) => onClick(e, item)}
          onDoubleClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!state.phone) openItem(item);
          }}
          onPointerEnter={() => router.prefetch(item.href)}
          onTouchStart={() => router.prefetch(item.href)}
        >
          <span className="folder-item-icon" aria-hidden="true" />
          <span className="folder-item-name" data-name="">
            {item.name}
          </span>
          {item.sub && <span className="folder-item-sub">{item.sub}</span>}
        </a>
      ))}
      {items.length === 0 && <p className="folder-empty">{empty}</p>}
    </div>
  );
}
