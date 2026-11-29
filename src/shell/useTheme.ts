'use client';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { DARK_QUERY, isThemeMode, resolveTheme, THEME_KEY, type ThemeMode } from './theme';

function readMode(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isThemeMode(v) ? v : 'system';
  } catch {
    return 'system';
  }
}

const apply = (mode: ThemeMode) =>
  document.documentElement.setAttribute('data-theme', resolveTheme(mode, matchMedia(DARK_QUERY).matches));

// The chosen mode lives in localStorage; `memory` holds it when storage is blocked.
let memory: ThemeMode | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener('storage', l);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', l);
  };
};
const snapshot = () => memory ?? readMode();
const serverSnapshot = (): ThemeMode => 'system';

/** The chosen mode and a setter that writes localStorage and `data-theme` (FR-107 ~ FR-110). */
export function useTheme(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void } {
  const mode = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  useEffect(() => {
    apply(mode);
    if (mode !== 'system') return;
    const media = matchMedia(DARK_QUERY);
    const follow = () => apply('system');
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage blocked: keep the mode for this page only (SDD 4.2.6).
      memory = next;
    }
    listeners.forEach((l) => l());
  }, []);

  return { mode, setMode };
}
