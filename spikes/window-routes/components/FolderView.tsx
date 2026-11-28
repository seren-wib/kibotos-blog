import Link from 'next/link';
import { href, listPosts, type CategoryRef } from '../lib/content';

// Same server component for the direct-entry page and the intercepted window.
export function FolderView({ cat, testId }: { cat: CategoryRef; testId: string }) {
  const posts = listPosts().filter((p) => p.locale === cat.locale && p.parent === cat.parent && p.category === cat.category);
  return (
    <div data-testid={testId}>
      <h2>FOLDER {cat.parent}/{cat.category}</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={href(p)} data-testid={`folder-link-${p.slug}`}>
              {p.slug}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
