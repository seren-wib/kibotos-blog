import { windowSpec } from './registry';
import { windowFromPath } from './url';
import type { Area, WindowAction, WindowKind, WindowState, WindowsState } from './types';

/**
 * Desktop area used before the browser reports the real one. The server does not know the
 * screen size, so the first render places windows for a 1920 px wide screen and `setPhone`
 * moves the untouched ones once the browser has measured (SDD 4.1.3).
 */
const REFERENCE_AREA: Area = { w: 1920, h: 960 };

/** Windows the home address opens (FR-29); `setPhone` closes them at phone width (FR-30). */
export const HOME_WINDOWS: readonly WindowKind[] = ['latest', 'glossary', 'categories'];

const isRoute = (kind: WindowKind) => kind === 'post' || kind === 'folder';

function _defaultRect(kind: WindowKind, area: Area = REFERENCE_AREA) {
  return windowSpec(kind).rect(area);
}

function _bringToFront(state: WindowsState, id: string, patch: Partial<WindowState> = {}): WindowsState {
  return {
    ...state,
    nextZ: state.nextZ + 1,
    windows: state.windows.map((w) => (w.id === id ? { ...w, ...patch, z: state.nextZ } : w)),
  };
}

function update(state: WindowsState, id: string, patch: (w: WindowState) => Partial<WindowState> | null): WindowsState {
  const target = state.windows.find((w) => w.id === id);
  const change = target && patch(target);
  if (!target || !change) return state;
  return { ...state, windows: state.windows.map((w) => (w.id === id ? { ...w, ...change } : w)) };
}

function newWindow(
  state: WindowsState,
  t: { id: string; kind: WindowKind; path: string | null; title: string; area?: Area; params?: Record<string, string> },
  extra: Partial<WindowState> = {},
): WindowState {
  const rect = _defaultRect(t.kind, t.area);
  return {
    id: t.id,
    kind: t.kind,
    path: t.path,
    title: t.title,
    status: isRoute(t.kind) ? 'loading' : 'ready',
    minimized: false,
    maximized: state.phone,
    rect,
    restore: state.phone ? rect : null,
    z: state.nextZ,
    entry: false,
    meta: null,
    ...(t.params ? { params: t.params } : {}),
    ...extra,
  };
}

function open(state: WindowsState, t: { id: string; kind: WindowKind; path: string | null; title: string; area?: Area; params?: Record<string, string> }) {
  const existing = state.windows.find((w) => w.id === t.id);
  if (existing) {
    // Same folder window, other folder address: only path and title change (FR-54).
    const patch: Partial<WindowState> = { minimized: false };
    if (t.path !== null && existing.path !== t.path) Object.assign(patch, { path: t.path, title: t.title });
    if (t.params !== undefined) patch.params = t.params;
    return _bringToFront(state, t.id, patch);
  }
  return { ...state, nextZ: state.nextZ + 1, windows: [...state.windows, newWindow(state, t)] };
}

function close(state: WindowsState, id: string): WindowsState {
  if (!state.windows.some((w) => w.id === id)) return state;
  return { ...state, windows: state.windows.filter((w) => w.id !== id) };
}

export function activeWindow(state: WindowsState): WindowState | null {
  let front: WindowState | null = null;
  for (const w of state.windows) if (!w.minimized && (!front || w.z > front.z)) front = w;
  return front;
}

export function initialState(pathname: string): WindowsState {
  const empty: WindowsState = { windows: [], nextZ: 1, phone: false };
  const locale = pathname.split('/')[1];

  if ((locale === 'kr' || locale === 'en') && pathname.split('/').filter(Boolean).length === 1) {
    return HOME_WINDOWS.reduce<WindowsState>(
      (s, kind) =>
        open(s, {
          id: kind,
          kind,
          path: windowSpec(kind).path(locale),
          title: windowSpec(kind).titleKey,
        }),
      empty,
    );
  }

  const target = windowFromPath(pathname);
  if (target) {
    const rect = _defaultRect(target.kind);
    const title = isRoute(target.kind) ? '' : windowSpec(target.kind).titleKey;
    const w = newWindow(empty, { ...target, title }, { status: 'ready', maximized: true, restore: rect, entry: true });
    return { ...empty, nextZ: 2, windows: [w] };
  }

  return open(empty, { id: 'error', kind: 'error', path: null, title: windowSpec('error').titleKey });
}

/**
 * The address turned out not to exist (`not-found.tsx`, FR-114). `initialState` already opens the
 * error dialog for addresses no window owns; a post or folder address with an unknown slug made a
 * direct entry window instead, which is replaced here.
 */
function notFound(state: WindowsState): WindowsState {
  const kept = state.windows.filter((w) => !w.entry);
  const hasError = kept.some((w) => w.id === 'error');
  if (hasError && kept.length === state.windows.length) return state;
  return open({ ...state, windows: kept }, { id: 'error', kind: 'error', path: null, title: windowSpec('error').titleKey });
}

function popstate(state: WindowsState, from: string, to: string, area?: Area): WindowsState {
  const left = windowFromPath(from);
  const next = windowFromPath(to);
  let s = state;

  if (left && next && left.id === next.id) {
    // Back inside the same folder window: change the folder, keep the window (4.1.4).
    return update(s, left.id, (w) => (w.path === next.path ? null : { path: next.path }));
  }
  if (left) {
    const owner = s.windows.find((w) => w.id === left.id && w.path === left.path);
    if (owner) s = close(s, owner.id);
  }
  if (!next) return s;
  const title = isRoute(next.kind) ? '' : windowSpec(next.kind).titleKey;
  return open(s, { ...next, title, area });
}

function setPhone(state: WindowsState, phone: boolean, area?: Area): WindowsState {
  let windows = state.windows;
  if (phone) {
    windows = windows
      .filter((w) => w.entry || !HOME_WINDOWS.includes(w.id as WindowKind))
      .map((w) => (w.maximized ? w : { ...w, maximized: true, restore: w.rect }));
  } else if (area) {
    // Move windows still at their reference place to the measured desktop.
    windows = windows.map((w) => {
      const ref = _defaultRect(w.kind);
      const moved = (r: WindowState['rect'] | null) =>
        r && r.x === ref.x && r.y === ref.y && r.w === ref.w && r.h === ref.h ? _defaultRect(w.kind, area) : r;
      return { ...w, rect: moved(w.rect)!, restore: moved(w.restore) };
    });
  }
  if (phone === state.phone && windows === state.windows) return state;
  return { ...state, phone, windows };
}

export function windowsReducer(state: WindowsState, action: WindowAction): WindowsState {
  switch (action.type) {
    case 'open':
      return open(state, action);
    case 'register':
      return update(state, action.id, () => ({ status: 'ready', title: action.title, meta: action.meta }));
    case 'fail':
      return update(state, action.id, (w) => (w.status === 'loading' ? { status: 'error' } : null));
    case 'retry':
      return update(state, action.id, (w) => (w.status === 'error' ? { status: 'loading' } : null));
    case 'notFound':
      return notFound(state);
    case 'close':
      return close(state, action.id);
    case 'minimize':
      return update(state, action.id, (w) => (w.minimized ? null : { minimized: true }));
    case 'toggleMaximize':
      return update(state, action.id, (w) =>
        w.maximized
          ? { maximized: false, rect: w.restore ?? w.rect, restore: null }
          : { maximized: true, restore: w.rect },
      );
    case 'focus': {
      const w = state.windows.find((x) => x.id === action.id);
      if (!w) return state;
      return activeWindow(state)?.id === w.id ? state : _bringToFront(state, w.id, { minimized: false });
    }
    case 'move':
      return update(state, action.id, (w) =>
        w.maximized ? null : { rect: { ...w.rect, x: w.rect.x + action.dx, y: w.rect.y + action.dy } },
      );
    case 'minimizeAll':
      return { ...state, windows: state.windows.map((w) => (w.minimized ? w : { ...w, minimized: true })) };
    case 'taskbarClick': {
      const w = state.windows.find((x) => x.id === action.id);
      if (w && !w.minimized && activeWindow(state)?.id === w.id) return update(state, w.id, () => ({ minimized: true }));
      return open(state, action);
    }
    case 'navigateFolder':
      return update(state, action.id, (w) => (w.kind === 'folder' ? { path: action.path, title: action.title } : null));
    case 'popstate':
      return popstate(state, action.from, action.to, action.area);
    case 'setPhone':
      return setPhone(state, action.phone, action.area);
  }
}
