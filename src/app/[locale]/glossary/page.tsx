import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { GlossaryWindow } from '@/features/glossary/GlossaryWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Glossary address (SDD 4.4): the glossary window over the shell. The browser reads #<slug> and opens at that term (FR-80).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/glossary/`,
    title: dict.window.glossary,
    description: `${dict.window.glossary} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function GlossaryPage() {
  return (
    <ClientWindowRoute kind="glossary">
      <GlossaryWindow />
    </ClientWindowRoute>
  );
}
