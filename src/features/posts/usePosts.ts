'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale, PostMeta } from '../../content/types';
import { loadPosts } from './postsStore';

export type PostsLoad = { posts: PostMeta[] | null; status: 'idle' | 'loading' | 'error' | 'ready'; load: () => void };

/**
 * `posts.json` for a window: `load` starts the request (again after a failure). With `eager` it
 * starts on mount (post list window, SDD 4.3.3); otherwise the window calls `load` (latest, 4.3.2).
 */
export function usePosts(locale: Locale, eager: boolean): PostsLoad {
  const [posts, setPosts] = useState<PostMeta[] | null>(null);
  const [status, setStatus] = useState<PostsLoad['status']>('idle');
  const busy = useRef(false);
  const alive = useRef(true);

  const load = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    loadPosts(locale).then(
      (list) => {
        busy.current = false;
        if (!alive.current) return;
        setPosts(list);
        setStatus('ready');
      },
      () => {
        busy.current = false;
        if (alive.current) setStatus('error');
      },
    );
  }, [locale]);

  useEffect(() => {
    alive.current = true;
    if (eager) load();
    return () => {
      alive.current = false;
    };
  }, [eager, load]);

  return { posts, status, load };
}
