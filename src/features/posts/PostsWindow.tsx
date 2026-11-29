'use client';
import { useMemo, useState } from 'react';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { CategoryTree, type TreePick } from './CategoryTree';
import { filterPosts } from './filter';
import { PostTable } from './PostTable';
import type { PostFilter } from './types';
import { usePosts } from './usePosts';
import './posts.css';

const LEVELS = ['all', '1', '2', '3', 'study'] as const;
const toLevel = (v: string): PostFilter['level'] => (v === 'all' || v === 'study' ? v : (Number(v) as 1 | 2 | 3));

/**
 * Post list window (SDD 4.3.3, 7.4): category tree on the left, the level and sort line and the
 * post table on the right. Loads `posts.json` when it opens (FR-42 ~ FR-47).
 */
export function PostsWindow() {
  const { locale, tree } = useShellData();
  const t = useDictionary().postsWindow;
  const { posts, status, load } = usePosts(locale, true);
  const [pick, setPick] = useState<TreePick>({});
  const [level, setLevel] = useState<PostFilter['level']>('all');
  const [sort, setSort] = useState<PostFilter['sort']>('newest');
  // Chapter order needs a category; leaving the category drops back to newest (FR-46).
  const shownSort = sort === 'chapter' && !pick.category ? 'newest' : sort;

  const shown = useMemo(
    () => (posts ? filterPosts(posts, { ...pick, level, sort: shownSort }) : []),
    [posts, pick, level, shownSort],
  );

  const choose = (next: TreePick) => {
    setPick(next);
    if (!next.category && sort === 'chapter') setSort('newest');
  };

  return (
    <div className="posts-window">
      <CategoryTree tree={tree} picked={pick} onPick={choose} />
      <div className="posts-main">
        <div className="posts-filters">
          <label>
            {t.level}{' '}
            <select value={String(level)} onChange={(e) => setLevel(toLevel(e.target.value))}>
              {LEVELS.map((v) => (
                <option key={v} value={v}>
                  {v === 'all' ? t.levelAll : v === 'study' ? t.levelStudy : `Lv${v}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.sort}{' '}
            <select value={shownSort} onChange={(e) => setSort(e.target.value as PostFilter['sort'])}>
              <option value="newest">{t.newest}</option>
              <option value="oldest">{t.oldest}</option>
              <option value="chapter" disabled={!pick.category}>
                {t.chapter}
              </option>
            </select>
          </label>
        </div>
        <PostTable
          posts={shown}
          empty={t.noMatch}
          status={status === 'loading' || status === 'idle' ? 'loading' : status === 'error' ? 'error' : null}
          onRetry={load}
        />
      </div>
    </div>
  );
}
