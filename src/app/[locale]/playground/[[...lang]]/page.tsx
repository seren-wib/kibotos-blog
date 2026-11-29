import type { Metadata } from 'next';
import { LOCALES, type Locale } from '@/content/types';
import { PlaygroundWindow } from '@/features/playground/PlaygroundWindow';
import { isPlaygroundLang, LANGS } from '@/features/playground/types';
import { LANG_NAMES } from '@/data/playground';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Playground addresses (SDD 4.6.1): `/<locale>/playground/` and `/<locale>/playground/<lang>/` for the
// six languages only. Anything else under playground/ is 404.
type Params = Promise<{ locale: string; lang?: string[] }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => [{ locale, lang: [] }, ...LANGS.map((lang) => ({ locale, lang: [lang] }))]);
}

async function read(params: Params) {
  const { locale, lang } = await params;
  const chosen = lang?.[0];
  return { locale: locale as Locale, lang: isPlaygroundLang(chosen) ? chosen : undefined };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, lang } = await read(params);
  const dict = getDictionary(locale);
  const title = lang ? `${dict.window.playground} · ${LANG_NAMES[lang]}` : dict.window.playground;
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/playground/${lang ? `${lang}/` : ''}`,
    title,
    description: `${title} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default async function PlaygroundPage({ params }: { params: Params }) {
  const { lang } = await read(params);
  return (
    <ClientWindowRoute kind="playground">
      <PlaygroundWindow lang={lang} />
    </ClientWindowRoute>
  );
}
