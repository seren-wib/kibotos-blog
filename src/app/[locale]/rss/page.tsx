import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { RssWindow } from '@/features/rss/RssWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// RSS address (SDD 4.6.2): the RSS window over the shell (FR-101). A feed is fetched once one is chosen.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/rss/`,
    title: dict.window.rss,
    description: `${dict.window.rss} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function RssPage() {
  return (
    <ClientWindowRoute kind="rss">
      <RssWindow />
    </ClientWindowRoute>
  );
}
