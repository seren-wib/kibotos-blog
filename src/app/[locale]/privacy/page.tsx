import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { PrivacyWindow } from '@/features/privacy/PrivacyWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Privacy policy address (SDD 4.10.11, FR-249): full text in server HTML, not in sitemap, not noindex.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/privacy/`,
    title: dict.window.privacy,
    description: `${dict.window.privacy} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function PrivacyPage() {
  return (
    <ClientWindowRoute kind="privacy">
      <PrivacyWindow />
    </ClientWindowRoute>
  );
}
