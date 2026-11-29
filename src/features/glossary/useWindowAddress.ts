'use client';
import { useEffect, useState } from 'react';
import { useWindows } from '../../windows/useWindows';
import type { WindowKind } from '../../windows/types';

/**
 * The address of the client window of `kind`, with its query or hash. A window opened by `open`
 * carries them in its path; a window entered from the address bar has only the path, and the
 * server never sees the query or hash, so the browser address is read once on mount (SDD 4.4.4, 4.5.5).
 */
export function useWindowAddress(kind: WindowKind): string | null {
  const { state } = useWindows();
  const path = state.windows.find((w) => w.kind === kind)?.path ?? null;
  const [entered, setEntered] = useState<string | null>(null);
  useEffect(() => {
    // Read after mount so the server HTML and the first client render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntered(location.pathname + location.search + location.hash);
  }, []);
  return path && /[?#]/.test(path) ? path : entered;
}
