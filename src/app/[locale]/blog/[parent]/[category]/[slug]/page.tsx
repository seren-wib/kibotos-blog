import { PostView } from '@/features/post/PostView';
import { postMetadata, postOf, postStaticParams, type PostParams } from '@/features/post/route';
import { blogPostingJsonLd } from '@/seo/jsonld';
import { RouteWindow } from '@/windows/RouteWindow';

// Post address entered directly: one maximized post window with the body in the server HTML (FR-35, FR-119).
export const dynamicParams = false;
export const generateStaticParams = postStaticParams;

export function generateMetadata({ params }: { params: Promise<PostParams> }) {
  return postMetadata(params);
}

export default async function PostPage({ params }: { params: Promise<PostParams> }) {
  const post = await postOf(params);
  // `<` is escaped so a title can never close the script tag.
  const jsonLd = JSON.stringify(blogPostingJsonLd(post)).replace(/</g, '\\u003c');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <RouteWindow entry path={post.path} title={post.title} meta={{ hasTranslation: post.hasTranslation }}>
        <PostView post={post} />
      </RouteWindow>
    </>
  );
}
