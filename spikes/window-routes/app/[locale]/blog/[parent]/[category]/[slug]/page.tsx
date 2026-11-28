import { listPosts, loadPost, type PostRef } from "../../../../../../lib/content";

export function generateStaticParams() {
  return listPosts();
}
export const dynamicParams = false;

export default async function PostPage({ params }: { params: Promise<PostRef> }) {
  const ref = await params;
  const { title, Body } = await loadPost(ref);
  return (
    <article data-testid="post-full">
      <h1>{title}</h1>
      <Body />
    </article>
  );
}

