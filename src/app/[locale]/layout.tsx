import type { ReactNode } from 'react';
import { LOCALES, type Locale } from '@/content/types';
import { Backdrop } from '@/scene/Backdrop';
import { SceneProvider } from '@/scene/SceneProvider';
import { Analytics } from '@/shell/Analytics';
import { bootInitScript } from '@/shell/boot';
import { BootScreen } from '@/shell/BootScreen';
import { getShellData } from '@/shell/builtData';
import { ConsentCard } from '@/shell/ConsentCard';
import { ConsentProvider } from '@/shell/ConsentProvider';
import { Desktop } from '@/shell/Desktop';
import { Ga4 } from '@/shell/Ga4';
import { ShellProvider } from '@/shell/ShellProvider';
import { ShellWindows } from '@/shell/ShellWindows';
import { Taskbar } from '@/shell/Taskbar';
import { themeInitScript } from '@/shell/theme';
import { TopBar } from '@/shell/TopBar';
import '@/styles/globals.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

// Shell layout (SDD 4.2.1): the backdrop, then the shell around the window manager. The page and
// the `@window` slot go to the window manager (SDD 2.1, 5.5.1). It also draws on a request for the 404
// inside the shell (not-found.tsx), so the shell data comes from the build output, not the content folder (4.2.1).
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
  const data = await getShellData(locale as Locale);
  return (
    // data-theme is set by the inline script before the first paint (FR-109).
    <html lang={locale === 'kr' ? 'ko' : 'en'} suppressHydrationWarning>
      <head>
        <meta name="google-adsense-account" content="ca-pub-9188608147369332" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
        <script dangerouslySetInnerHTML={{ __html: bootInitScript() }} />
      </head>
      <body>
        <SceneProvider>
          <Backdrop />
          <ShellProvider data={data}>
            <ConsentProvider>
              <ShellWindows windowSlot={window}>
                <TopBar />
                <Desktop />
                {children}
                <Taskbar />
                <ConsentCard />
                <Ga4 />
              </ShellWindows>
            </ConsentProvider>
          </ShellProvider>
        </SceneProvider>
        <BootScreen />
        <Analytics />
      </body>
    </html>
  );
}
