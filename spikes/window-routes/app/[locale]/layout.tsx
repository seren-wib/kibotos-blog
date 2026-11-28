import type { ReactNode } from 'react';
import Link from 'next/link';
import { WindowHost } from '../../components/WindowHost';

export function generateStaticParams() {
  return [{ locale: 'kr' }, { locale: 'en' }];
}
export const dynamicParams = false;

export default async function LocaleLayout({
  children,
  modal,
  params,
}: {
  children: ReactNode;
  modal: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <html lang={locale === 'kr' ? 'ko' : 'en'}>
      <body>
        <header data-testid="shell">shell top bar ({locale})</header>
        <main data-testid="desktop">{children}</main>
        <WindowHost modal={modal} />
        <footer>
          taskbar{' '}
          <Link href={`/${locale}/blog/dev/git/post-b/`} data-testid="taskbar-post-b">
            post-b
          </Link>
        </footer>
      </body>
    </html>
  );
}
