import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { NoticesWindow } from '@/features/notices/NoticesWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Notices address (SDD 4.10.3): the notices window over the shell (FR-203). It is noindex (DR-11).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'notices',
    locale,
    path: `/${locale}/notices/`,
    title: dict.window.notices,
    description: `${dict.window.notices} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function NoticesPage() {
  return (
    <ClientWindowRoute kind="notices">
      <NoticesWindow />
    </ClientWindowRoute>
  );
}
