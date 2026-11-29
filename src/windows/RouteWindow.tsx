'use client';
import { useEffect, type ReactNode } from 'react';
import type { WindowState } from './types';
import { windowFromPath } from './url';
import { useWindowsContext } from './useWindows';
import { WindowFrame } from './WindowFrame';
import { WindowLayer } from './WindowManager';

/**
 * Used by route pages (SDD 3.1, 5.2.5). On direct entry (`entry`) it draws the window frame
 * and the server-rendered body in place, so the first HTML holds the body (FR-119). Inside
 * the `@window` slot it hands the body to the window store and draws nothing.
 */
export function RouteWindow({
  path,
  title,
  meta = null,
  entry = false,
  children,
}: {
  path: string;
  title: string;
  meta?: WindowState['meta'];
  entry?: boolean;
  children: ReactNode;
}) {
  const { state, dispatch, setBody, bodies } = useWindowsContext();
  const id = windowFromPath(path)?.id ?? path;
  const w = state.windows.find((x) => x.id === id);
  const exists = w !== undefined;

  useEffect(() => {
    if (!entry) setBody(id, children);
  }, [entry, id, children, setBody]);

  useEffect(() => {
    if (exists) dispatch({ type: 'register', id, title, meta });
    // `meta` is compared by value so a new object each render does not loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exists, id, title, meta?.hasTranslation, dispatch]);

  if (!entry || !w?.entry) return null;
  // A folder window entered directly that moved (FR-54) shows the body its intercepted route handed over.
  const moved = w.path !== path;
  return (
    <WindowLayer>
      <WindowFrame window={w} title={moved ? undefined : title}>
        {moved ? (bodies[id] ?? children) : children}
      </WindowFrame>
    </WindowLayer>
  );
}
