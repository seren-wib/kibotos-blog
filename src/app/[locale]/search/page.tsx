import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { SearchWindow } from '@/features/search/SearchWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Search address (SDD 4.5.5): one static page; the browser reads ?q= and searches (FR-152). It is noindex (DR-11).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'search',
    locale,
    path: `/${locale}/search/`,
    title: dict.window.search,
    description: `${dict.window.search} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function SearchPage() {
  return (
    <ClientWindowRoute kind="search">
      <SearchWindow />
    </ClientWindowRoute>
  );
}
