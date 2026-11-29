import 'server-only';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPost, getPosts } from '../../content/posts';
import { LOCALES, type Locale, type Post } from '../../content/types';
import { pageMetadata } from '../../seo/metadata';

// Shared by the direct-entry post page and the intercepted `@window/(.)blog/...` page (SDD 5.5.1).
export type PostParams = { locale: string; parent: string; category: string; slug: string };

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Every published post of the locale the parent layout passes. */
export async function postStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  return (await getPosts(params.locale)).map(({ parent, category, slug }) => ({ parent, category, slug }));
}

/** The post of the address, or the not-found response. */
export async function postOf(params: Promise<PostParams>): Promise<Post> {
  const { locale, parent, category, slug } = await params;
  const post = isLocale(locale) ? await getPost(locale, parent, category, slug) : null;
  if (!post) notFound();
  return post;
}

/** Title, summary, canonical, hreflang, Open Graph and feed link of the post (SDD 4.8.3). */
export async function postMetadata(params: Promise<PostParams>): Promise<Metadata> {
  const post = await postOf(params);
  return pageMetadata({
    kind: 'post',
    locale: post.locale,
    path: post.path,
    title: post.title,
    description: post.summary,
    hasTranslation: post.hasTranslation,
  });
}
