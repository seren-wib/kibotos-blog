import type { ReactNode } from 'react';
import '@/styles/globals.css';

const locales = ['kr', 'en'] as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <html lang={locale === 'kr' ? 'ko' : 'en'}>
      <body>{children}</body>
    </html>
  );
}
