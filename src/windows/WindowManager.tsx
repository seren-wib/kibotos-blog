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
}: {
  /** The `@window` parallel route slot. Its `RouteWindow`s draw nothing themselves. */
  windowSlot?: ReactNode;
  children?: ReactNode;
  /** Body component for each client window kind (`src/features/`). */
  views?: Partial<Record<WindowKind, WindowView>>;
  labels?: Partial<WindowLabels>;
  /** Turns a window into its visible title; client windows hold a dictionary key. */
  titleOf?: (w: WindowState) => string;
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
      openTarget({
        id: target?.id ?? kind,
        kind,
        path,
        title: isRoute(kind) ? (params?.title ?? '') : windowSpec(kind).titleKey,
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
      locale,
      bodies,
      setBody,
      labels: { ...DEFAULT_LABELS, ...labels },
      titleOf: titleOf ?? ((w) => w.title),
      defaultIds,
    }),
    [state, open, openTarget, locale, bodies, setBody, labels, titleOf, defaultIds],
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
