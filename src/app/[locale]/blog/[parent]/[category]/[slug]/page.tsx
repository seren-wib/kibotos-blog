import { PostView } from '@/features/post/PostView';
import { postMetadata, postOf, postStaticParams, type PostParams } from '@/features/post/route';
import { RouteWindow } from '@/windows/RouteWindow';

// Post address entered directly: one maximized post window with the body in the server HTML (FR-35, FR-119).
export const dynamicParams = false;
export const generateStaticParams = postStaticParams;

export function generateMetadata({ params }: { params: Promise<PostParams> }) {
  return postMetadata(params);
}

export default async function PostPage({ params }: { params: Promise<PostParams> }) {
  const post = await postOf(params);
  return (
    <RouteWindow entry path={post.path} title={post.title} meta={{ hasTranslation: post.hasTranslation }}>
      <PostView post={post} />
    </RouteWindow>
  );
}
