'use client';
import { useEffect, useRef, useState } from 'react';
import { PostTable } from '../posts/PostTable';
import { usePosts } from '../posts/usePosts';
import { useDictionary, useShellData } from '../../shell/ShellProvider';

const STEP = 50;

/**
 * Latest posts window (SDD 4.3.2, 7.3): the first 50 posts come with the shell data and are in
 * the server HTML. When the sentinel under the table comes into view and posts are left, it loads
 * `posts.json` once, then adds 50 rows at a time from memory (FR-36 ~ FR-41, FR-153).
 */
export function LatestWindow() {
  const { locale, latest, totalPosts } = useShellData();
  const t = useDictionary().postTable;
  const { posts, status, load } = usePosts(locale, false);
  const [count, setCount] = useState(latest.length);
  const sentinel = useRef<HTMLDivElement>(null);
  const source = posts ?? latest;
  const left = count < totalPosts;

  // Once the file has come, the rows asked for while it loaded appear.
  const wanted = useRef(false);
  useEffect(() => {
    if (posts && wanted.current) {
      wanted.current = false;
      setCount((c) => Math.min(c + STEP, posts.length));
    }
  }, [posts]);

  const more = useRef(() => {});
  useEffect(() => {
    more.current = () => {
      if (!left || status === 'loading') return;
      if (posts) setCount((c) => Math.min(c + STEP, posts.length));
      else {
        wanted.current = true;
        load();
      }
    };
  }, [left, status, posts, load]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) more.current();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="latest-window">
      <PostTable
        posts={source.slice(0, count)}
        empty={t.empty}
        status={status === 'loading' ? 'loading' : status === 'error' ? 'error' : null}
        onRetry={() => {
          wanted.current = true;
          load();
        }}
        tail={<div ref={sentinel} className="post-table-sentinel" aria-hidden="true" />}
      />
    </div>
  );
}
