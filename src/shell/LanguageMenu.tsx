'use client';
import { usePathname } from 'next/navigation';
import { LOCALES } from '../content/types';
import { activeWindow } from '../windows/reducer';
import { useWindows } from '../windows/useWindows';
import { DropdownMenu } from './DropdownMenu';
import { otherLocalePath } from './locale';
import { useDictionary, useShellData } from './ShellProvider';

/** Korean and English with a ✓ on the current one. Plain links, so the document reloads (FR-102 ~ FR-104). */
export function LanguageMenu() {
  const { locale } = useShellData();
  const dict = useDictionary();
  const pathname = usePathname();
  const { state } = useWindows();
  // The window that owns the address tells whether the post has a translation (SDD 4.2.5).
  const owner = state.windows.find((w) => w.path === pathname) ?? activeWindow(state);
  const hasTranslation = owner?.meta?.hasTranslation ?? false;

  return (
    <DropdownMenu label={dict.topBar.languages} button={dict.topBar.languages}>
      {() =>
        LOCALES.map((l) => (
          <a
            key={l}
            role="menuitemradio"
            aria-checked={l === locale}
            className="dropdown-item"
            href={otherLocalePath(pathname, l, hasTranslation)}
          >
            {l === locale ? `✓ ${dict.language[l]}` : dict.language[l]}
          </a>
        ))
      }
    </DropdownMenu>
  );
}
