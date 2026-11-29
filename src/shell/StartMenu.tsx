'use client';
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import type { WindowKind } from '../windows/types';
import { useWindows } from '../windows/useWindows';
import { useDictionary, useShellData } from './ShellProvider';

type Item = { key: keyof ReturnType<typeof useDictionary>['startMenu']; kind: WindowKind | null; href: string };

/**
 * The cascading start menu (FR-16 ~ FR-19, FR-150). Every item is an `a` that is in the HTML
 * even while the menu is closed. Choosing one opens its window and closes the menu.
 */
export function StartMenu({
  open: isOpen,
  onClose,
  ignore,
}: {
  open: boolean;
  onClose: () => void;
  /** Element whose pointerdown should not count as outside (the menu button). */
  ignore?: RefObject<HTMLElement | null>;
}) {
  const { locale, tree } = useShellData();
  const dict = useDictionary();
  const { open, dispatch } = useWindows();
  const root = useRef<HTMLDivElement>(null);
  const [cats, setCats] = useState(false);
  const [parent, setParent] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !ignore?.current?.contains(t)) onClose();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [isOpen, onClose, ignore]);

  const choose = (e: MouseEvent, run: () => void) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    run();
    setCats(false);
    setParent(null);
    onClose();
  };

  const l = `/${locale}`;
  const before: Item[] = [
    { key: 'home', kind: null, href: `${l}/` },
    { key: 'posts', kind: 'posts', href: `${l}/posts/` },
  ];
  const after: Item[] = [
    { key: 'glossary', kind: 'glossary', href: `${l}/glossary/` },
    { key: 'playground', kind: 'playground', href: `${l}/playground/` },
    { key: 'profile', kind: 'profile', href: `${l}/about/` },
    { key: 'rss', kind: 'rss', href: `${l}/rss/` },
    { key: 'notices', kind: 'notices', href: `${l}/notices/` },
    { key: 'privacy', kind: 'privacy', href: `${l}/privacy/` },
  ];
  const link = (item: Item) => (
    <li key={item.key} role="none">
      <a
        role="menuitem"
        href={item.href}
        onClick={(e) =>
          choose(e, () => (item.kind ? open(item.kind) : dispatch({ type: 'minimizeAll' })))
        }
      >
        {dict.startMenu[item.key]}
      </a>
    </li>
  );

  return (
    <div ref={root} className="start-menu" role="menu" aria-label={dict.startMenu.label} hidden={!isOpen}>
      <ul role="none">
        {before.map(link)}
        <li role="none" onPointerEnter={() => setCats(true)} onPointerLeave={() => setCats(false)}>
          <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={isOpen && cats} onClick={() => setCats((v) => !v)}>
            {dict.startMenu.categories} ▸
          </button>
          <ul role="menu" aria-label={dict.startMenu.categories} hidden={!(isOpen && cats)}>
            {tree.slice(0, 4).map((node) => (
              <li
                key={node.key}
                role="none"
                onPointerEnter={() => setParent(node.key)}
                onPointerLeave={() => setParent(null)}
              >
                <a
                  role="menuitem"
                  href={node.path}
                  aria-haspopup={node.children.length > 0 ? 'menu' : undefined}
                  aria-expanded={node.children.length > 0 ? parent === node.key : undefined}
                  onClick={(e) => choose(e, () => open('folder', { parent: node.key, title: node.label }))}
                >
                  {node.label}
                  {node.children.length > 0 && ' ▸'}
                </a>
                {node.children.length > 0 && (
                  <ul role="menu" aria-label={node.label} hidden={parent !== node.key}>
                    {node.children.map((c) => (
                      <li key={c.key} role="none">
                        <a
                          role="menuitem"
                          href={c.path}
                          onClick={(e) =>
                            choose(e, () => open('folder', { parent: node.key, category: c.key, title: c.label }))
                          }
                        >
                          {c.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </li>
        {after.map(link)}
      </ul>
    </div>
  );
}
