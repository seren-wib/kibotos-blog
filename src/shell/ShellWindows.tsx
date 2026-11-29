'use client';
import { useCallback, type ReactNode } from 'react';
import type { WindowState } from '../windows/types';
import { WindowManager } from '../windows/WindowManager';
import { views } from '../features/views';
import { useDictionary } from './ShellProvider';
import { windowTitle } from './Taskbar';

/**
 * The window manager with the dictionary's frame labels and window titles. A client component,
 * because the server layout cannot pass the `titleOf` function across.
 */
export function ShellWindows({ windowSlot, children }: { windowSlot?: ReactNode; children: ReactNode }) {
  const dict = useDictionary();
  const titleOf = useCallback((w: WindowState) => windowTitle(w, dict), [dict]);
  return (
    <WindowManager windowSlot={windowSlot} views={views} labels={dict.window} titleOf={titleOf}>
      {children}
    </WindowManager>
  );
}
