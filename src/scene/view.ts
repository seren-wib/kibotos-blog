import type { Theme, View } from './types';

/** Viewport size and the shell's `--top-bar-height` token, read in the browser. */
export function readView(): View {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--top-bar-height');
  return { width: window.innerWidth, height: window.innerHeight, topBar: Number.parseFloat(raw) || 0 };
}

/** The painted theme. The shell resolves System into `light` or `dark` on `<html data-theme>`. */
export function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
