import { RouteWindow } from '../../../../../../../components/WindowHost';
import { href, listPosts, loadPost, type PostRef } from '../../../../../../../lib/content';

export function generateStaticParams() {
  return listPosts();
}
export const dynamicParams = false;

// Intercepted version: reached only by client-side navigation from inside the shell.
export default async function PostWindow({ params }: { params: Promise<PostRef> }) {
  const ref = await params;
  const { title, Body } = await loadPost(ref);
  return (
    <RouteWindow path={href(ref)}>
      <article data-testid="post-window">
        <h1>{title}</h1>
        <Body />
      </article>
    </RouteWindow>
  );
}
