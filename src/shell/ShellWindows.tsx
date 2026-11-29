'use client';
import { useCallback, useMemo, type ReactNode } from 'react';
import type { WindowState } from '../windows/types';
import { WindowManager } from '../windows/WindowManager';
import { views } from '../features/views';
import { useDictionary } from './ShellProvider';
import { windowTitle } from './Taskbar';

/**
 * The window manager with the dictionary's frame labels and window titles. A client component,
 * because the server layout cannot pass the `titleOf` function across. The loading pane and the
 * fetch error strings come from the `states` dictionary (SDD 7.12).
 */
export function ShellWindows({ windowSlot, children }: { windowSlot?: ReactNode; children: ReactNode }) {
  const dict = useDictionary();
  const titleOf = useCallback((w: WindowState) => windowTitle(w, dict), [dict]);
  const labels = useMemo(
    () => ({ ...dict.window, loading: dict.states.loading, failed: dict.states.failed, retry: dict.states.retry }),
    [dict],
  );
  return (
    <WindowManager windowSlot={windowSlot} views={views} labels={labels} titleOf={titleOf}>
      {children}
    </WindowManager>
  );
}
