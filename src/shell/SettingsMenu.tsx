'use client';
import { usePathname } from 'next/navigation';
import { LOCALES } from '../content/types';
import { activeWindow } from '../windows/reducer';
import { useWindows } from '../windows/useWindows';
import { DropdownMenu } from './DropdownMenu';
import { otherLocalePath } from './locale';
import { FONT_FAMILY, READING_FONTS, READING_SIZES } from './reading';
import { useDictionary, useShellData } from './ShellProvider';
import { useReading } from './useReading';

const mark = (on: boolean, label: string) => (on ? `✓ ${label}` : label);

function SettingsIcon() {
  return (
    <svg className="theme-icon-svg" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

/** Korean and English with a ✓ on the current one. Plain links, so the document reloads (FR-102 ~ FR-104). */
function LanguageItems() {
  const { locale } = useShellData();
  const dict = useDictionary();
  const pathname = usePathname();
  const { state } = useWindows();
  // The window that owns the address tells whether the post has a translation (SDD 4.2.5).
  const owner = state.windows.find((w) => w.path === pathname) ?? activeWindow(state);
  const hasTranslation = owner?.meta?.hasTranslation ?? false;
  return LOCALES.map((l) => (
    <a
      key={l}
      role="menuitemradio"
      aria-checked={l === locale}
      className="dropdown-item"
      href={otherLocalePath(pathname, l, hasTranslation)}
    >
      {mark(l === locale, dict.language[l])}
    </a>
  ));
}

/** The top-bar Settings button: language, font and text size. Font and size keep the menu open (FR-288 ~ FR-290). */
export function SettingsMenu() {
  const dict = useDictionary();
  const { font, size, setFont, setSize } = useReading();
  const t = dict.settings;
  return (
    <DropdownMenu
      label={dict.topBar.settings}
      button={
        <>
          <span className="theme-icon" aria-hidden="true">
            <SettingsIcon />
          </span>
          {dict.topBar.settings}
        </>
      }
    >
      {() => (
        <>
          <div role="group" aria-label={t.language} className="dropdown-group">
            <span className="dropdown-group-label" aria-hidden="true">
              {t.language}
            </span>
            <LanguageItems />
          </div>
          <div role="group" aria-label={t.font} className="dropdown-group">
            <span className="dropdown-group-label" aria-hidden="true">
              {t.font}
            </span>
            {READING_FONTS.map((f) => (
              <button
                key={f}
                type="button"
                role="menuitemradio"
                aria-checked={f === font}
                className="dropdown-item"
                style={{ fontFamily: FONT_FAMILY[f] }}
                onClick={() => setFont(f)}
              >
                {mark(f === font, t.fonts[f])}
              </button>
            ))}
          </div>
          <div role="group" aria-label={t.size} className="dropdown-group">
            <span className="dropdown-group-label" aria-hidden="true">
              {t.size}
            </span>
            {READING_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                role="menuitemradio"
                aria-checked={s === size}
                className="dropdown-item"
                onClick={() => setSize(s)}
              >
                {mark(s === size, t.sizes[s])}
              </button>
            ))}
          </div>
        </>
      )}
    </DropdownMenu>
  );
}
