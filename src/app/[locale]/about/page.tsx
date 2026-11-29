import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { ProfileWindow } from '@/features/profile/ProfileWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Profile address (SDD 4.6.3): the profile window over the shell (FR-101).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/about/`,
    title: dict.window.profile,
    description: `${dict.window.profile} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function AboutPage() {
  return (
    <ClientWindowRoute kind="profile">
      <ProfileWindow />
    </ClientWindowRoute>
  );
}
