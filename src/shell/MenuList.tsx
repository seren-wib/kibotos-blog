'use client';
import { useState } from 'react';
import type { MenuItem } from './menu';

/** Reusable menu item list with nested submenus, shared by context and dropdown menus (SDD 4.10.6, 5.6.4). */
export function MenuList({
  items,
  label,
  onSelect,
  flipLeft = false,
}: {
  items: MenuItem[];
  label: string;
  onSelect: () => void;
  flipLeft?: boolean;
}) {
  const [openSub, setOpenSub] = useState<string | null>(null);

  return (
    <ul role="menu" aria-label={label} className="menu-list">
      {items.map((item) => {
        if (item.separator) {
          return <li key={item.id} role="separator" className="menu-separator" />;
        }
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const text = item.checked ? `✓ ${item.label}` : item.label;
        const cls = item.bold ? 'menu-item menu-item-bold' : 'menu-item';

        if (hasChildren) {
          const expanded = openSub === item.id;
          return (
            <li
              key={item.id}
              role="none"
              className="menu-row"
              onPointerEnter={() => setOpenSub(item.id)}
              onPointerLeave={() => setOpenSub((cur) => (cur === item.id ? null : cur))}
            >
              <button
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={expanded}
                className={cls}
                onClick={() => setOpenSub((cur) => (cur === item.id ? null : item.id))}
              >
                {text} ▸
              </button>
              {expanded && (
                <div className={flipLeft ? 'menu-sub menu-sub-left' : 'menu-sub'}>
                  <MenuList items={item.children!} label={item.label} onSelect={onSelect} flipLeft={flipLeft} />
                </div>
              )}
            </li>
          );
        }

        if (item.href) {
          return (
            <li key={item.id} role="none" className="menu-row">
              <a
                role="menuitem"
                href={item.href}
                className={cls}
                onClick={() => {
                  item.run?.();
                  onSelect();
                }}
              >
                {text}
              </a>
            </li>
          );
        }

        return (
          <li key={item.id} role="none" className="menu-row">
            <button
              type="button"
              role="menuitem"
              className={cls}
              onClick={() => {
                item.run?.();
                onSelect();
              }}
            >
              {text}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
