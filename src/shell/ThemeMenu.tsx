'use client';
import { DropdownMenu } from './DropdownMenu';
import { useDictionary } from './ShellProvider';
import type { ThemeMode } from './theme';
import { useTheme } from './useTheme';

const MODES: ThemeMode[] = ['light', 'dark', 'system'];
const ICON: Record<ThemeMode, string> = { light: 'sun', dark: 'moon', system: 'monitor' };

function ThemeIcon({ name }: { name: string }) {
  if (name === 'moon') {
    return (
      <svg className="theme-icon-svg" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 9.5A5.5 5.5 0 1 1 6.5 3a4.5 4.5 0 0 0 6.5 6.5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (name === 'monitor') {
    return (
      <svg className="theme-icon-svg" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="1.5" y="2.5" width="13" height="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 14.5h6M8 11.5v3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg className="theme-icon-svg" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Light, Dark, System. The button shows the chosen mode's icon and name (FR-107, FR-108). */
export function ThemeMenu() {
  const dict = useDictionary();
  const { mode, setMode } = useTheme();
  return (
    <DropdownMenu
      label={`${dict.topBar.theme}: ${dict.theme[mode]}`}
      button={
        <>
          <span className="theme-icon" data-icon={ICON[mode]} aria-hidden="true">
            <ThemeIcon name={ICON[mode]} />
          </span>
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
