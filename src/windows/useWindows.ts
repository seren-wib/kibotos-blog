'use client';
import { useContext } from 'react';
import { WindowsContext, type WindowsContextValue } from './context';
import type { WindowAction, WindowKind, WindowsState } from './types';

/** @internal Full context for the window module's own components. */
export function useWindowsContext(): WindowsContextValue {
  const value = useContext(WindowsContext);
  if (!value) throw new Error('useWindows must be called inside <WindowManager>');
  return value;
}

export function useWindows(): {
  state: WindowsState;
  dispatch: (action: WindowAction) => void;
  open: (kind: WindowKind, params?: Record<string, string>) => void;
} {
  const { state, dispatch, open } = useWindowsContext();
  return { state, dispatch, open };
}
