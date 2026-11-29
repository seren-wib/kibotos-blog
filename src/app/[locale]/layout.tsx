import type { ReactNode } from 'react';
import { LOCALES } from '@/content/types';
import { WindowManager } from '@/windows/WindowManager';
import '@/styles/globals.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

// Shell layout: the page and the `@window` slot go to the window manager (SDD 2.1, 5.5.1).
// The shell parts, the client window views and the dictionaries come in with the shell (SPMP 3 order 2).
export default async function LocaleLayout({
  children,
  window,
  params,
}: {
  children: ReactNode;
  window: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <html lang={locale === 'kr' ? 'ko' : 'en'}>
      <body>
        <WindowManager windowSlot={window}>{children}</WindowManager>
      </body>
    </html>
  );
}
