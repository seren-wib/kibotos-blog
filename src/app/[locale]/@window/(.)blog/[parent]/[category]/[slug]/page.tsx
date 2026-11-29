import { PostView } from '@/features/post/PostView';
import { postOf, postStaticParams, type PostParams } from '@/features/post/route';
import { RouteWindow } from '@/windows/RouteWindow';

// Post opened inside the shell (intercepting route): hands the body to the window manager (FR-32, FR-33).
export const dynamicParams = false;
export const generateStaticParams = postStaticParams;

export default async function InterceptedPostPage({ params }: { params: Promise<PostParams> }) {
  const post = await postOf(params);
  return (
    <RouteWindow path={post.path} title={post.title} meta={{ hasTranslation: post.hasTranslation }}>
      <PostView post={post} />
    </RouteWindow>
  );
}
