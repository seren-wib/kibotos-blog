'use client';
import type { ReactNode } from 'react';
import type { WindowKind } from './types';
import { useWindowsContext } from './useWindows';
import { WindowFrame } from './WindowFrame';
import { WindowLayer } from './WindowManager';

/**
 * Used by client window address pages (SDD 4.1.3, 5.2.5). Draws the window's first state in
 * the server HTML; the browser keeps the same component inside the frame.
 */
export function ClientWindowRoute({ kind, children }: { kind: WindowKind; children: ReactNode }) {
  const { state } = useWindowsContext();
  const w = state.windows.find((x) => x.kind === kind && x.entry);
  if (!w) return null;
  return (
    <WindowLayer>
      <WindowFrame window={w}>{children}</WindowFrame>
    </WindowLayer>
  );
}
