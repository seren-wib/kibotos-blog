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
