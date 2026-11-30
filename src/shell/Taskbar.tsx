'use client';
import { useCallback, useRef, useState } from 'react';
import type { Dictionary } from '../i18n';
import { activeWindow } from '../windows/reducer';
import { windowSpec } from '../windows/registry';
import type { WindowKind, WindowState } from '../windows/types';
import { pathOfWindow } from '../windows/url';
import { useWindows } from '../windows/useWindows';
import { useDictionary, useShellData } from './ShellProvider';
import { StartMenu } from './StartMenu';
import { Tray } from './Tray';

const MAIN: Extract<WindowKind, 'posts' | 'categories' | 'glossary' | 'playground' | 'profile'>[] = [
  'posts',
  'categories',
  'glossary',
  'playground',
  'profile',
];
/** Windows that get their own button after the main menu (SDD 4.2.3). */
const OWN_BUTTON: ReadonlySet<WindowKind> = new Set(['post', 'folder', 'rss', 'search', 'latest', 'info', 'privacy']);

/** Route windows carry their real title; client windows carry a dictionary key (`window.<kind>`). */
export function windowTitle(w: WindowState, dict: Dictionary): string {
  if (w.kind === 'post' || w.kind === 'folder') return w.title;
  const [group, key] = windowSpec(w.kind).titleKey.split('.') as ['window', keyof Dictionary['window']];
  return dict[group][key] ?? w.title;
}

/** Menu button, 6 main menu buttons, a button per other open window, tray. One line (FR-8 ~ FR-13, FR-20, FR-176, FR-177). */
export function Taskbar() {
  const { locale } = useShellData();
  const dict = useDictionary();
  const { state, dispatch } = useWindows();
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setMenu(false), []);
  const active = activeWindow(state);

  const click = (kind: WindowKind, w?: WindowState) =>
    dispatch({
      type: 'taskbarClick',
      id: w?.id ?? kind,
      kind,
      path: w ? w.path : pathOfWindow(kind, locale),
      title: w ? w.title : windowSpec(kind).titleKey,
    });

  const button = (key: string, label: string, pressed: boolean, onClick: () => void, extra?: object) => (
    <button
      key={key}
      type="button"
      className="taskbar-button"
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      {...extra}
    >
      <span className="taskbar-label">{label}</span>
    </button>
  );

  return (
    <footer className="taskbar">
      <div role="toolbar" aria-label={dict.taskbar.label} className="taskbar-row">
        <button
          ref={menuButton}
          type="button"
          className="taskbar-button taskbar-menu"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}
        >
          {dict.taskbar.menu}
        </button>
        <StartMenu open={menu} onClose={close} ignore={menuButton} />
        <div className="taskbar-main">
          {button('home', dict.taskbar.home, false, () => dispatch({ type: 'minimizeAll' }))}
          {MAIN.map((kind) => button(kind, dict.taskbar[kind], active?.id === kind, () => click(kind)))}
          {button('notices', dict.taskbar.notices, active?.id === 'notices', () => click('notices'))}
        </div>
        {state.windows
          .filter((w) => OWN_BUTTON.has(w.kind))
          .map((w) =>
            button(w.id, windowTitle(w, dict), active?.id === w.id, () => click(w.kind, w), { 'data-window-id': w.id }),
          )}
        <Tray />
      </div>
    </footer>
  );
}
