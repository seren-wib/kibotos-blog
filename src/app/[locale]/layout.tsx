import type { Metadata } from 'next';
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
import { readingInitScript } from '@/shell/reading';
import { themeInitScript } from '@/shell/theme';
import { TopBar } from '@/shell/TopBar';
// Reading fonts of the settings menu, bundled under /_next/static/media (SDD 4.2.8, FR-289, NFR-46).
import '@fontsource/noto-sans-kr/400.css';
import '@fontsource/noto-sans-kr/700.css';
import '@fontsource/ibm-plex-sans-kr/400.css';
import '@fontsource/ibm-plex-sans-kr/700.css';
import '@fontsource/nanum-gothic/400.css';
import '@fontsource/nanum-gothic/700.css';
import '@fontsource/nanum-myeongjo/400.css';
import '@fontsource/nanum-myeongjo/700.css';
import '@/styles/globals.css';

export const dynamicParams = false;

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/site.webmanifest',
};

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
    // data-theme and the reading attributes are set by inline scripts before the first paint (FR-109, FR-291).
    <html lang={locale === 'kr' ? 'ko' : 'en'} suppressHydrationWarning>
      <head>
        <meta name="google-adsense-account" content="ca-pub-9188608147369332" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
        <script dangerouslySetInnerHTML={{ __html: readingInitScript() }} />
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
