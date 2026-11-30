import type { Locale } from '../content/types';
import type { WindowKind } from '../windows/types';
import { pathOfWindow } from '../windows/url';

/** One entry in a menu list or context menu (SDD 5.6.1, FR-145, FR-146). */
export type MenuItem = {
  id: string;
  label: string;
  bold?: boolean;
  href?: string;
  checked?: boolean;
  /** Group rule. Not a menuitem (SDD 7.15.1). */
  separator?: boolean;
  children?: MenuItem[];
  run?: () => void;
};

export type IconOrder = 'default' | 'name';

export type IconRef = {
  id: string;
  name: string;
  kind: Extract<WindowKind, 'latest' | 'glossary' | 'playground' | 'profile' | 'folder'>;
  parent?: string;
  path?: string;
  sub?: string;
};

/** Clamps a menu's top-left corner so all four edges stay inside the viewport (SDD 4.10.6, 5.6.4, FR-216). */
export function menuPosition(
  point: { x: number; y: number },
  size: { w: number; h: number },
  viewport: { w: number; h: number },
): { x: number; y: number } {
  const maxX = Math.max(0, viewport.w - size.w);
  const maxY = Math.max(0, viewport.h - size.h);
  return {
    x: Math.max(0, Math.min(point.x, maxX)),
    y: Math.max(0, Math.min(point.y, maxY)),
  };
}

/** Returns a new icon array sorted in default order or by locale name (SDD 5.6.4, FR-213). */
export function sortIcons(icons: IconRef[], order: IconOrder, locale: Locale): IconRef[] {
  if (order === 'default') return [...icons];
  const collator = new Intl.Collator(locale === 'kr' ? 'ko' : 'en');
  return [...icons].sort((a, b) => collator.compare(a.name, b.name));
}

/** Returns the path opened by a desktop icon, or `/<locale>/` when the window has no URL (SDD 5.6.4, FR-218). */
export function iconPath(icon: IconRef, locale: Locale): string {
  if (icon.kind === 'folder') return icon.path ?? `/${locale}/blog/${icon.parent ?? icon.id}/`;
  return pathOfWindow(icon.kind, locale) ?? `/${locale}/`;
}
