'use client';
import { useRouter } from 'next/navigation';
import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { windowFromPath } from './url';
import { useWindowsContext } from './useWindows';

/**
 * Link that opens a route window (FR-32, FR-33). It is a real `a` with `href`, so it works
 * without JavaScript. A plain click opens the loading window first, then pushes through the
 * router. It prefetches only on pointer enter or touch (SDD 4.3.8).
 */
export function WindowLink({
  href,
  windowTitle = '',
  onClick,
  onPointerEnter,
  onTouchStart,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; windowTitle?: string }) {
  const { openTarget } = useWindowsContext();
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target && rest.target !== '_self') return;
    const target = windowFromPath(href);
    if (!target) return;
    e.preventDefault();
    openTarget({ ...target, title: windowTitle });
  };

  return (
    <a
      {...rest}
      href={href}
      onClick={handleClick}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        router.prefetch(href);
      }}
      onTouchStart={(e) => {
        onTouchStart?.(e);
        router.prefetch(href);
      }}
    />
  );
}
