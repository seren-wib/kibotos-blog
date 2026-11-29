import { windowSpec } from './registry';
import type { Locale } from '../content/types';
import type { WindowKind, WindowsState } from './types';

const LOCALES: readonly string[] = ['kr', 'en'];

// First path segment after the locale → client window kind (SDD 4.1.1).
const CLIENT_SEGMENTS: Record<string, WindowKind> = {
  posts: 'posts',
  glossary: 'glossary',
  about: 'profile',
  playground: 'playground',
  rss: 'rss',
  search: 'search',
  notices: 'notices',
  privacy: 'privacy',
};

export function windowFromPath(pathname: string): { id: string; kind: WindowKind; path: string } | null {
  const segments = pathname.split('/').filter(Boolean);
  const [locale, first, ...rest] = segments;
  if (!locale || !LOCALES.includes(locale) || !first) return null;
  const path = `/${segments.join('/')}/`;

  if (first === 'blog') {
    if (rest.length === 1 || rest.length === 2) return { id: `folder:${rest[0]}`, kind: 'folder', path };
    if (rest.length === 3) return { id: `post:${path}`, kind: 'post', path };
    return null;
  }

  const kind = CLIENT_SEGMENTS[first];
  if (!kind) return null;
  if (rest.length > (kind === 'playground' ? 1 : 0)) return null;
  return { id: kind, kind, path };
}

export function pathOfWindow(kind: WindowKind, locale: Locale, params?: Record<string, string>): string | null {
  return windowSpec(kind).path(locale, params);
}

// History tracking (SDD 4.1.2). Each history entry the window manager pushes carries a
// sequence number in `history.state`; `stack[n]` is the address of entry n.
const SEQ = 'kibotosSeq';
let stack: string[] = [];

const here = () => location.pathname + location.search;
const currentSeq = (): number | undefined => {
  const state = history.state as Record<string, unknown> | null;
  return typeof state?.[SEQ] === 'number' ? (state[SEQ] as number) : undefined;
};

let pendingBase: number | null = null;

/** Sequence number of the entry being left; starts tracking at an untagged entry. */
function base(): number {
  const seq = currentSeq();
  if (seq !== undefined) return seq;
  stack = [here()];
  return 0;
}

/** Pushes a window address the window manager changes itself (client windows, FR-151). */
export function _pushPath(path: string): void {
  if (path === here()) return;
  const b = base();
  stack = [...stack.slice(0, b + 1), path];
  history.pushState({ ...(history.state ?? {}), [SEQ]: b + 1 }, '', path);
}

/** Call right before `router.push` for a route window (FR-33). */
export function _beginRouterPush(): void {
  pendingBase = base();
}

/** Call once the router has pushed: tags the new entry like `_pushPath` would. */
export function _endRouterPush(): void {
  if (pendingBase === null || currentSeq() !== undefined) return;
  const b = pendingBase;
  pendingBase = null;
  stack = [...stack.slice(0, b + 1), here()];
  history.replaceState({ ...(history.state ?? {}), [SEQ]: b + 1 }, '', here());
}

/** Test hook: forgets the tracked entries. */
export function _resetHistory(): void {
  stack = [];
  pendingBase = null;
}

const front = (s: WindowsState) =>
  s.windows.filter((w) => !w.minimized).reduce<WindowsState['windows'][number] | null>((a, w) => (a && a.z > w.z ? a : w), null);

export function syncUrl(prev: WindowsState, next: WindowsState, locale: Locale): void {
  const current = here();
  const owner = prev.windows.find((w) => w.path !== null && (w.path === current || w.path === location.pathname));
  // A window that is still open keeps the address; a folder window that moved (`navigateFolder`)
  // gets its new address from the router push that follows.
  if (!owner || next.windows.some((w) => w.id === owner.id)) return;

  const home = `/${locale}/`;
  const seq = currentSeq();
  const below = seq !== undefined && seq > 0 ? stack[seq - 1] : undefined;
  if (below !== undefined && (below === home || next.windows.some((w) => w.path === below))) {
    history.back();
    return;
  }
  history.replaceState({ ...(history.state ?? {}) }, '', front(next)?.path ?? home);
}
