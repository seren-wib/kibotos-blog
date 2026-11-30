'use client';
import { usePathname, useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './windows.css';
import {
  DEFAULT_LABELS,
  WindowsContext,
  type OpenTarget,
  type WindowLabels,
  type WindowsContextValue,
  type WindowView,
} from './context';
import { HOME_WINDOWS, initialState, windowsReducer } from './reducer';
import { windowSpec } from './registry';
import type { Locale } from '../content/types';
import type { Area, WindowKind, WindowState } from './types';
import { _beginRouterPush, _endRouterPush, _pushPath, pathOfWindow, syncUrl, windowFromPath } from './url';
import { WindowFrame } from './WindowFrame';

const PHONE = '(max-width: 640px)';
/**
 * How long a route window waits for its server-rendered body before it shows the fetch error
 * (SDD 4.1.2). The router gives no failure signal for a payload that never arrives: a request
 * that fails outright makes Next.js load the address as a new document instead.
 */
export const LOAD_TIMEOUT_MS = 10_000;
const isRoute = (kind: WindowKind) => kind === 'post' || kind === 'folder';

/** Fixed layer over the desktop area that holds window frames (SDD 7.0). */
export function WindowLayer({ children, layerRef }: { children: ReactNode; layerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div className="window-layer" ref={layerRef}>
      {children}
    </div>
  );
}

export function WindowManager({
  windowSlot,
  children,
  views = {},
  labels,
  titleOf,
  loadTimeoutMs = LOAD_TIMEOUT_MS,
}: {
  /** The `@window` parallel route slot. Its `RouteWindow`s draw nothing themselves. */
  windowSlot?: ReactNode;
  children?: ReactNode;
  /** Body component for each client window kind (`src/features/`). */
  views?: Partial<Record<WindowKind, WindowView>>;
  labels?: Partial<WindowLabels>;
  /** Turns a window into its visible title; client windows hold a dictionary key. */
  titleOf?: (w: WindowState) => string;
  /** Wait before a loading route window shows the fetch error. */
  loadTimeoutMs?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const locale: Locale = pathname.split('/')[1] === 'en' ? 'en' : 'kr';
  const [state, dispatch] = useReducer(windowsReducer, pathname, initialState);
  const [defaultIds] = useState<ReadonlySet<string>>(
    () => new Set(windowFromPath(pathname) || pathname.split('/').filter(Boolean).length !== 1 ? [] : HOME_WINDOWS),
  );
  const [bodies, setBodies] = useState<Record<string, ReactNode>>({});
  const layer = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  const prevRef = useRef(state);
  const lastPath = useRef(pathname);

  const area = (): Area | undefined =>
    layer.current && layer.current.clientWidth > 0
      ? { w: layer.current.clientWidth, h: layer.current.clientHeight }
      : undefined;

  // Address follows closing the window that owns it (4.1.2).
  useEffect(() => {
    stateRef.current = state;
    syncUrl(prevRef.current, state, locale);
    prevRef.current = state;
    // A window that replaced the address itself (a playground language change, FR-159) is ahead
    // of `usePathname`, which follows in a transition. Back before that transition must still
    // leave from the real address (FR-34).
    lastPath.current = location.pathname;
  }, [state, locale]);

  // Phone width and the real desktop size, once mounted and on every width change (4.1.3).
  useEffect(() => {
    const media = window.matchMedia?.(PHONE);
    const report = () => dispatch({ type: 'setPhone', phone: media?.matches ?? false, area: area() });
    report();
    media?.addEventListener('change', report);
    return () => media?.removeEventListener('change', report);
  }, []);

  // Back and forward (4.1.4). `popstate` fires before React sees the new pathname.
  useEffect(() => {
    const onPop = () => {
      dispatch({ type: 'popstate', from: lastPath.current, to: location.pathname, area: area() });
      lastPath.current = location.pathname;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    lastPath.current = pathname;
    _endRouterPush();
  }, [pathname]);

  // Hourglass cursor while any window is loading (FR-113).
  const busy = state.windows.some((w) => w.status === 'loading');
  useEffect(() => {
    if (busy) document.documentElement.dataset.busy = '';
    else delete document.documentElement.dataset.busy;
  }, [busy]);

  // A route window whose body has not arrived in time shows the fetch error (4.1.2).
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const loading = new Set(state.windows.filter((w) => w.status === 'loading').map((w) => w.id));
    for (const [id, timer] of timers.current)
      if (!loading.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    for (const id of loading)
      if (!timers.current.has(id))
        timers.current.set(
          id,
          setTimeout(() => {
            timers.current.delete(id);
            dispatch({ type: 'fail', id });
          }, loadTimeoutMs),
        );
  }, [state.windows, loadTimeoutMs]);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const retry = useCallback(
    (id: string) => {
      const w = stateRef.current.windows.find((x) => x.id === id);
      if (!w || w.status !== 'error' || w.path === null) return;
      dispatch({ type: 'retry', id });
      if (location.pathname === w.path) {
        router.refresh();
      } else {
        _beginRouterPush();
        router.push(w.path);
      }
    },
    [router],
  );

  const openTarget = useCallback(
    (t: OpenTarget) => {
      const existing = stateRef.current.windows.find((w) => w.id === t.id);
      dispatch({ type: 'open', ...t, area: area() });
      if (t.path === null) return;
      if (isRoute(t.kind) && !existing) {
        _beginRouterPush();
        router.push(t.path);
      } else {
        _pushPath(t.path);
        lastPath.current = location.pathname;
      }
    },
    [router],
  );

  const open = useCallback(
    (kind: WindowKind, params?: Record<string, string>) => {
      const path = pathOfWindow(kind, locale, params);
      const target = path ? windowFromPath(path.split(/[?#]/)[0]) : null;
      const id =
        target?.id ??
        (kind === 'info' ? `info:${params?.subject === 'icon' && params.iconId ? params.iconId : 'site'}` : kind);
      openTarget({
        id,
        kind,
        path,
        title: isRoute(kind) ? (params?.title ?? '') : windowSpec(kind).titleKey,
        ...(params ? { params } : {}),
      });
    },
    [locale, openTarget],
  );

  const setBody = useCallback(
    (id: string, body: ReactNode) => setBodies((b) => (b[id] === body ? b : { ...b, [id]: body })),
    [],
  );

  const value = useMemo<WindowsContextValue>(
    () => ({
      state,
      dispatch,
      open,
      openTarget,
      retry,
      locale,
      bodies,
      setBody,
      labels: { ...DEFAULT_LABELS, ...labels },
      titleOf: titleOf ?? ((w) => w.title),
      defaultIds,
    }),
    [state, open, openTarget, retry, locale, bodies, setBody, labels, titleOf, defaultIds],
  );

  return (
    <WindowsContext.Provider value={value}>
      {children}
      <WindowLayer layerRef={layer}>
        {state.windows
          .filter((w) => !w.entry)
          .map((w) => {
            const View = views[w.kind];
            return (
              <WindowFrame key={w.id} window={w}>
                {isRoute(w.kind) ? bodies[w.id] : View ? <View window={w} /> : null}
              </WindowFrame>
            );
          })}
      </WindowLayer>
      {windowSlot}
    </WindowsContext.Provider>
  );
}
