import type { Metadata } from 'next';
import type { Locale } from '@/content/types';
import { PostsWindow } from '@/features/posts/PostsWindow';
import { getDictionary } from '@/i18n';
import { pageMetadata } from '@/seo/metadata';
import { ClientWindowRoute } from '@/windows/ClientWindowRoute';

// Post list address (SDD 4.3.3): the post list window over the shell. The table fills in once posts.json comes.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const dict = getDictionary(locale);
  return pageMetadata({
    kind: 'tool',
    locale,
    path: `/${locale}/posts/`,
    title: dict.window.posts,
    description: `${dict.window.posts} · kibotos.dev`,
    hasTranslation: true,
  });
}

export default function PostsPage() {
  return (
    <ClientWindowRoute kind="posts">
      <PostsWindow />
    </ClientWindowRoute>
  );
}
