'use client';
import { type FormEvent } from 'react';
import { useWindows } from '../windows/useWindows';
import { SettingsMenu } from './SettingsMenu';
import { useDictionary, useShellData } from './ShellProvider';
import { ThemeMenu } from './ThemeMenu';

/** Logo, post search, Settings and display mode. One line at any width (FR-1, FR-82, FR-176, FR-288). */
export function TopBar() {
  const { locale } = useShellData();
  const dict = useDictionary();
  const { open } = useWindows();
  // The box is uncontrolled: a query typed before hydration stays in the DOM, and submit reads it
  // from there (FR-82). A controlled value would be reset to '' when React hydrates.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q');
    open('search', { q: typeof q === 'string' ? q.trim() : '' });
  };

  return (
    <header className="top-bar">
      <a className="top-bar-logo" href={`/${locale}/`} aria-label={dict.topBar.home}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 20px pixel logo, no resizing needed */}
        <img src="/logo.png" alt="" width={20} height={20} />
        <span>kibotos.dev</span>
      </a>
      <form role="search" className="top-bar-search" action={`/${locale}/search/`} onSubmit={submit}>
        <input
          type="search"
          name="q"
          aria-label={dict.topBar.search}
          placeholder={dict.topBar.searchPlaceholder}
        />
      </form>
      <div className="top-bar-menus">
        <SettingsMenu />
        <ThemeMenu />
      </div>
    </header>
  );
}
