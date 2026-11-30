'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { menuPosition, type MenuItem } from './menu';
import { MenuList } from './MenuList';

/** Positioned right-click menu clamped inside the viewport (SDD 4.10.6, 5.6.4, FR-145, FR-146, FR-215, FR-216). */
export function ContextMenu({
  x,
  y,
  label,
  items,
  onClose,
}: {
  x: number;
  y: number;
  label: string;
  items: MenuItem[];
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [flipLeft, setFlipLeft] = useState(false);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const size = { w: el.offsetWidth, h: el.offsetHeight };
    const next = menuPosition({ x, y }, size, { w: vw, h: vh });
    setPos(next);
    setFlipLeft(next.x + size.w + 160 > vw);
  }, [x, y, items]);

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) onClose();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  return (
    <div ref={root} className="context-menu" style={{ left: pos.x, top: pos.y }} onClick={(e) => e.stopPropagation()}>
      <MenuList items={items} label={label} onSelect={onClose} flipLeft={flipLeft} />
    </div>
  );
}
