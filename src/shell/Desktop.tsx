'use client';
import { usePathname } from 'next/navigation';
import { useCallback, useMemo, useState, type MouseEvent } from 'react';
import { LOCALES } from '../content/types';
import { useScene } from '../scene/SceneProvider';
import { absoluteUrl } from '../seo/metadata';
import { activeWindow } from '../windows/reducer';
import { useWindows } from '../windows/useWindows';
import { ContextMenu } from './ContextMenu';
import { DesktopIcon } from './DesktopIcon';
import { otherLocalePath } from './locale';
import { iconPath, sortIcons, type IconOrder, type IconRef, type MenuItem } from './menu';
import { useDictionary, useShellData } from './ShellProvider';
import type { ThemeMode } from './theme';
import { useSelection } from './useSelection';
import { useTheme } from './useTheme';

const FIXED = ['latest', 'glossary', 'playground', 'profile'] as const;
const MODES: ThemeMode[] = ['light', 'dark', 'system'];

type MenuState =
  | { kind: 'desktop'; x: number; y: number }
  | { kind: 'icon'; iconId: string; x: number; y: number }
  | null;

/** The area between the top bar and the taskbar: 8 icons in 2 columns, empty clicks clear, right-click menus (FR-2 ~ FR-7, FR-145, FR-146, FR-212 ~ FR-220, FR-242 ~ FR-246). */
export function Desktop() {
  const { locale, tree } = useShellData();
  const dict = useDictionary();
  const pathname = usePathname();
  const { state, open, dispatch } = useWindows();
  const { selectedId, select, clear } = useSelection();
  const { moonClick } = useScene();
  const { mode, setMode } = useTheme();
  const [iconOrder, setIconOrder] = useState<IconOrder>('default');
  const [menu, setMenu] = useState<MenuState>(null);

  const closeMenu = useCallback(() => setMenu(null), []);

  const icons = useMemo<IconRef[]>(() => {
    const base: IconRef[] = [
      ...FIXED.map((kind) => ({ id: kind, name: dict.desktop[kind], kind })),
      ...tree.slice(0, 4).map((node) => ({
        id: node.key,
        name: node.label,
        kind: 'folder' as const,
        parent: node.key,
        path: node.path,
        sub: dict.count.posts(node.count),
      })),
    ];
    return sortIcons(base, iconOrder, locale);
  }, [dict, tree, iconOrder, locale]);

  const openIcon = useCallback(
    (icon: IconRef) => {
      if (icon.kind === 'folder') open('folder', { parent: icon.parent ?? icon.id, title: icon.name });
      else open(icon.kind);
    },
    [open],
  );

  const empty = (e: MouseEvent) => {
    clear();
    setMenu(null);
    moonClick({ x: e.clientX, y: e.clientY });
  };

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    const iconEl = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-icon]');
    if (iconEl?.dataset.icon) {
      select(iconEl.dataset.icon);
      setMenu({ kind: 'icon', iconId: iconEl.dataset.icon, x: e.clientX, y: e.clientY });
    } else {
      // Empty desktop right-click keeps the current icon selection (SDD 4.10.6).
      setMenu({ kind: 'desktop', x: e.clientX, y: e.clientY });
    }
  };

  const owner = state.windows.find((w) => w.path === pathname) ?? activeWindow(state);
  const hasTranslation = owner?.meta?.hasTranslation ?? false;

  const menuItems = useMemo<MenuItem[]>(() => {
    if (!menu) return [];
    if (menu.kind === 'icon') {
      const target = icons.find((i) => i.id === menu.iconId);
      if (!target) return [];
      return [
        { id: 'open', label: dict.contextMenu.open, bold: true, run: () => openIcon(target) },
        {
          id: 'copy',
          label: dict.contextMenu.copyLink,
          run: () => void navigator.clipboard?.writeText(absoluteUrl(iconPath(target, locale))),
        },
        {
          id: 'props',
          label: dict.contextMenu.properties,
          run: () => open('info', { subject: 'icon', iconId: target.id }),
        },
      ];
    }
    return [
      { id: 'refresh', label: dict.contextMenu.refresh, run: () => window.location.reload() },
      {
        id: 'sort',
        label: dict.contextMenu.sortIcons,
        children: [
          {
            id: 'sort-name',
            label: dict.contextMenu.sortName,
            checked: iconOrder === 'name',
            run: () => setIconOrder('name'),
          },
          {
            id: 'sort-default',
            label: dict.contextMenu.sortDefault,
            checked: iconOrder === 'default',
            run: () => setIconOrder('default'),
          },
        ],
      },
      { id: 'show-desktop', label: dict.contextMenu.showDesktop, run: () => dispatch({ type: 'minimizeAll' }) },
      { id: 'sep-view', label: '', separator: true },
      {
        id: 'theme',
        label: dict.contextMenu.theme,
        children: MODES.map((m) => ({
          id: `theme-${m}`,
          label: dict.theme[m],
          checked: mode === m,
          run: () => setMode(m),
        })),
      },
      {
        id: 'languages',
        label: dict.contextMenu.languages,
        children: LOCALES.map((l) => ({
          id: `lang-${l}`,
          label: dict.language[l],
          checked: l === locale,
          href: otherLocalePath(pathname, l, hasTranslation),
        })),
      },
      { id: 'sep-locale', label: '', separator: true },
      { id: 'notices', label: dict.contextMenu.notices, run: () => open('notices') },
      { id: 'rss', label: dict.contextMenu.rss, run: () => open('rss') },
      { id: 'sep-links', label: '', separator: true },
      { id: 'about', label: dict.contextMenu.aboutSite, run: () => open('info', { subject: 'site' }) },
    ];
  }, [menu, icons, dict, openIcon, locale, open, iconOrder, dispatch, mode, setMode, pathname, hasTranslation]);

  return (
    <div className="desktop" data-desktop="" onClick={empty} onContextMenu={onContextMenu}>
      <div className="desktop-icons">
        {icons.map((icon) => (
          <DesktopIcon
            key={icon.id}
            id={icon.id}
            name={icon.name}
            sub={icon.sub}
            selected={selectedId === icon.id}
            phone={state.phone}
            onSelect={select}
            onOpen={() => openIcon(icon)}
          />
        ))}
      </div>
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          label={menu.kind === 'icon' ? dict.contextMenu.icon : dict.contextMenu.desktop}
          items={menuItems}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
