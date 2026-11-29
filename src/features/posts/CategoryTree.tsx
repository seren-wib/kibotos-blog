'use client';
import { useState } from 'react';
import type { CategoryNode } from '../../content/types';
import { useDictionary } from '../../shell/ShellProvider';

export type TreePick = { parent?: string; category?: string };

/**
 * Folding category tree under an 'all posts' button: each top category with its post count and, once
 * unfolded, its categories (SDD 7.4.1). Top categories start folded (FR-42, FR-43).
 */
export function CategoryTree({
  tree,
  picked,
  onPick,
}: {
  tree: CategoryNode[];
  picked: TreePick;
  onPick: (pick: TreePick) => void;
}) {
  const t = useDictionary().postsWindow;
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (key: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const isPicked = (parent?: string, category?: string) =>
    picked.parent === parent && picked.category === category;

  const item = (label: string, count: number, pick: TreePick) => (
    <button type="button" className="tree-pick" onClick={() => onPick(pick)}>
      <span data-label="">{label}</span>
      <span data-count="">{`(${count})`}</span>
    </button>
  );

  return (
    <div className="category-tree">
      <button
        type="button"
        className="tree-pick tree-all"
        aria-pressed={isPicked()}
        onClick={() => onPick({})}
      >
        {t.allPosts}
      </button>
      <ul role="tree" aria-label={t.tree}>
        {tree.map((node) => {
          const expanded = open.has(node.key);
          return (
            <li
              key={node.key}
              role="treeitem"
              aria-level={1}
              aria-selected={isPicked(node.key)}
              aria-expanded={node.children.length ? expanded : undefined}
            >
              <div className="tree-row">
                <button
                  type="button"
                  className="tree-toggle"
                  aria-expanded={expanded}
                  aria-label={`${t.expand} ${node.label}`}
                  disabled={node.children.length === 0}
                  onClick={() => toggle(node.key)}
                >
                  {expanded ? '▾' : '▸'}
                </button>
                {item(node.label, node.count, { parent: node.key })}
              </div>
              {expanded && (
                <ul role="group">
                  {node.children.map((c) => (
                    <li
                      key={c.key}
                      role="treeitem"
                      aria-level={2}
                      aria-selected={isPicked(node.key, c.key)}
                      className="tree-row tree-child"
                    >
                      {item(c.label, c.count, {
                        parent: node.key,
                        category: c.key,
                      })}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
