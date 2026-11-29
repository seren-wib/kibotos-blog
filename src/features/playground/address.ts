import type { Locale } from '../../content/types';
import type { WindowState } from '../../windows/types';
import { isPlaygroundLang, type PlaygroundLang } from './types';

/** The language of a `/<locale>/playground/<lang>/` address, or null. */
export function langOfPath(path: string | null | undefined): PlaygroundLang | null {
  const [, , first, lang] = (path ?? '').split(/[?#]/)[0].split('/');
  return first === 'playground' && isPlaygroundLang(lang) ? lang : null;
}

/**
 * The address after choosing `lang`, or null to leave the address alone. Only the playground window
 * that owns the current address moves it (SDD 4.1.2, 4.6.4, FR-159).
 */
export function _langAddress(
  windows: readonly WindowState[],
  current: string,
  locale: Locale,
  lang: PlaygroundLang,
): string | null {
  const owner = windows.find((w) => w.path !== null && w.path.split(/[?#]/)[0] === current);
  if (owner?.kind !== 'playground') return null;
  const next = `/${locale}/playground/${lang}/`;
  return next === current ? null : next;
}
