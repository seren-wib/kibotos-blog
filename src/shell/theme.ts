import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

export const THEME_KEY = 'theme';
export const DARK_QUERY = '(prefers-color-scheme: dark)';

export const isThemeMode = (v: unknown): v is ThemeMode => v === 'light' || v === 'dark' || v === 'system';

/** The theme to paint (SDD 5.3.2, FR-108, FR-110). */
export function resolveTheme(mode: ThemeMode, systemDark: boolean): 'light' | 'dark' {
  return mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
}

// Kept as one literal so the CSP hash stays the same across builds (FR-109, SDD 9).
const INIT = `(function(){var m;try{m=localStorage.getItem('${THEME_KEY}')}catch(e){}if(m!=='light'&&m!=='dark'){m=matchMedia('${DARK_QUERY}').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',m)})()`;

/** Inline `<head>` script that sets `data-theme` before the first paint (FR-109). */
export function themeInitScript(): string {
  return INIT;
}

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
