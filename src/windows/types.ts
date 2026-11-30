// Window manager types (SDD 4.1.1, 5.2.1).
import type { Locale } from '../content/types';

export type WindowKind =
  | 'latest'
  | 'categories'
  | 'posts'
  | 'glossary'
  | 'profile'
  | 'playground'
  | 'rss'
  | 'search'
  | 'folder'
  | 'post'
  | 'error'
  | 'notices'
  | 'info'
  | 'privacy';

export type Rect = { x: number; y: number; w: number; h: number };

/** Size of the desktop area (between top bar and taskbar) in px. */
export type Area = { w: number; h: number };

export type WindowState = {
  id: string;
  kind: WindowKind;
  path: string | null;
  title: string;
  /** `error`: the server-rendered body did not arrive in time (SDD 4.1.2). */
  status: 'loading' | 'ready' | 'error';
  minimized: boolean;
  maximized: boolean;
  rect: Rect;
  restore: Rect | null;
  z: number;
  entry: boolean;
  meta: { hasTranslation: boolean } | null;
  params?: Record<string, string>;
};

export type WindowsState = { windows: WindowState[]; nextZ: number; phone: boolean };

/** What `open`, `taskbarClick` need to create a window that is not open yet. */
type Target = { id: string; kind: WindowKind; path: string | null; title: string; area?: Area; params?: Record<string, string> };

export type WindowAction =
  | ({ type: 'open' } & Target)
  | { type: 'register'; id: string; title: string; meta: WindowState['meta'] }
  | { type: 'fail'; id: string }
  | { type: 'retry'; id: string }
  | { type: 'notFound' }
  | { type: 'close'; id: string }
  | { type: 'minimize'; id: string }
  | { type: 'toggleMaximize'; id: string }
  | { type: 'focus'; id: string }
  | { type: 'move'; id: string; dx: number; dy: number }
  | { type: 'minimizeAll' }
  | ({ type: 'taskbarClick' } & Target)
  | { type: 'navigateFolder'; id: string; path: string; title: string }
  | { type: 'popstate'; from: string; to: string; area?: Area }
  | { type: 'setPhone'; phone: boolean; area?: Area };

export type WindowSpec = {
  /** Dictionary key of the window title (`src/i18n/`). */
  titleKey: string;
  /** Icon name; the icon set belongs to the shell. */
  icon: string;
  /** Default place and size in px for a desktop area. */
  rect: (area: Area) => Rect;
  /** Has a main menu button on the taskbar (FR-8). */
  mainMenu: boolean;
  /** Builds the window address, or null for windows that keep the address. */
  path: (locale: Locale, params?: Record<string, string>) => string | null;
};
