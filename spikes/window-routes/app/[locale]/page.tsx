import Link from 'next/link';
import { href, listPosts } from '../../lib/content';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const posts = listPosts().filter((p) => p.locale === locale);
  return (
    <div data-testid="home">
      <h1>HOME-MARKER latest posts</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={href(p)} data-testid={`link-${p.slug}`}>
              {p.slug}
            </Link>
          </li>
        ))}
      </ul>
      <Link href={`/${locale}/blog/dev/git/`} data-testid="link-folder">dev/git folder</Link>
    </div>
  );
}
