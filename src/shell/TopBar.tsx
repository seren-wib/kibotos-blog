'use client';
import { useState, type FormEvent } from 'react';
import { useWindows } from '../windows/useWindows';
import { LanguageMenu } from './LanguageMenu';
import { useDictionary, useShellData } from './ShellProvider';
import { ThemeMenu } from './ThemeMenu';

/** Logo, post search, Languages and display mode. One line at any width (FR-1, FR-82, FR-176). */
export function TopBar() {
  const { locale } = useShellData();
  const dict = useDictionary();
  const { open } = useWindows();
  const [q, setQ] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    open('search', { q: q.trim() });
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
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>
      <div className="top-bar-menus">
        <LanguageMenu />
        <ThemeMenu />
      </div>
    </header>
  );
}
