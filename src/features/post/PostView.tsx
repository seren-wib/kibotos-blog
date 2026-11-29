import type { MDXComponents } from 'mdx/types';
import type { ComponentType } from 'react';
import { compilePost } from '../../content/mdx';
import { getNeighbors } from '../../content/posts';
import type { Post, PostMeta } from '../../content/types';
import { getDictionary } from '../../i18n';
import { WindowLink } from '../../windows/WindowLink';
import { AiChip } from '../posts/AiChip';
import { mdxComponents } from './mdxComponents';
import './post.css';

/** Level chip text; posts with no level show a dash (DR-7). */
const levelText = (level: Post['level']) => (level === null ? '—' : `Lv${level}`);

function Neighbor({ post, side, label }: { post: PostMeta | null; side: 'prev' | 'next'; label: string }) {
  if (!post) return <span className={`post-neighbor post-neighbor-${side}`} />;
  return (
    <WindowLink href={post.path} windowTitle={post.title} className={`post-neighbor post-neighbor-${side}`} data-neighbor={side}>
      <span className="post-neighbor-label">{label}</span>
      <span className="post-neighbor-title">{post.title}</span>
    </WindowLink>
  );
}

/**
 * Server component of the post window (SDD 4.3.5, 5.4.4): head, compiled body, previous and next.
 * The direct-entry page and the intercepted route draw the same view.
 */
export async function PostView({ post }: { post: Post }) {
  const [{ Body }, { prev, next }] = await Promise.all([compilePost(post), getNeighbors(post)]);
  const Content = Body as ComponentType<{ components?: MDXComponents }>;
  const t = getDictionary(post.locale).post;

  return (
    <div className="post" lang={post.locale === 'kr' ? 'ko' : 'en'}>
      <article className="post-main">
        <header className="post-head">
          <h1 className="post-title" data-field="title">
            {post.title}
          </h1>
          <p className="post-info">
            <span data-field="category">{`${post.parent}/${post.category}`}</span>
            <span className="post-level" data-field="level">
              {levelText(post.level)}
            </span>
            <time dateTime={post.date} data-field="date">
              {post.date}
            </time>
            {post.lastmod && (
              <span>
                {t.lastmod}{' '}
                <time dateTime={post.lastmod} data-field="lastmod">
                  {post.lastmod}
                </time>
              </span>
            )}
            {post.aiGenerated && <AiChip locale={post.locale} />}
          </p>
        </header>
        <div className="post-body">
          <Content components={mdxComponents} />
        </div>
        <nav className="post-neighbors" aria-label={t.neighbors}>
          <Neighbor post={prev} side="prev" label={t.prev} />
          <Neighbor post={next} side="next" label={t.next} />
        </nav>
      </article>
    </div>
  );
}
