'use client';
import { DropdownMenu } from './DropdownMenu';
import { useDictionary } from './ShellProvider';
import type { ThemeMode } from './theme';
import { useTheme } from './useTheme';

const MODES: ThemeMode[] = ['light', 'dark', 'system'];
const ICON: Record<ThemeMode, string> = { light: 'sun', dark: 'moon', system: 'monitor' };

/** Light, Dark, System. The button shows the chosen mode's icon and name (FR-107, FR-108). */
export function ThemeMenu() {
  const dict = useDictionary();
  const { mode, setMode } = useTheme();
  return (
    <DropdownMenu
      label={`${dict.topBar.theme}: ${dict.theme[mode]}`}
      button={
        <>
          <span className="theme-icon" data-icon={ICON[mode]} aria-hidden="true" />
          {dict.theme[mode]}
        </>
      }
    >
      {(close) =>
        MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="menuitemradio"
            aria-checked={m === mode}
            className="dropdown-item"
            onClick={() => {
              setMode(m);
              close();
            }}
          >
            {dict.theme[m]}
          </button>
        ))
      }
    </DropdownMenu>
  );
}
