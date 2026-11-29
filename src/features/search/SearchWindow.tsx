'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { useWindows } from '../../windows/useWindows';
import { WindowLink } from '../../windows/WindowLink';
import { findTerms, loadNames, type TermName } from '../glossary/glossaryStore';
import { useWindowAddress } from '../glossary/useWindowAddress';
import { loadIndex, searchPosts } from './search';
import { suggest } from './suggest';
import type { SearchIndex } from './types';
import './search.css';

const STEP = 20;

type Load = { status: 'loading' | 'error' } | { status: 'ready'; index: SearchIndex; names: TermName[] };

/** The `q` of a window address, trimmed; '' when there is none. */
function queryOf(address: string): string {
  const search = address.split('#')[0].split('?')[1] ?? '';
  return (new URLSearchParams(search).get('q') ?? '').trim();
}

/**
 * Search result window (SDD 4.5, 7.8). The query comes from the window address, so a direct
 * entry and a top-bar search draw the same thing (FR-82, FR-152). The search index and the term
 * names are fetched on the first search (NFR-3). Post hits draw 20 at a time (FR-89); with no hit
 * at all it shows the zero-result note, a spelling suggestion and two way-outs (FR-90, FR-91).
 */
export function SearchWindow() {
  const { locale } = useShellData();
  const t = useDictionary().search;
  const { open } = useWindows();
  const address = useWindowAddress('search');
  const q = address === null ? null : queryOf(address);

  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<'posts' | 'terms'>('posts');
  const [count, setCount] = useState(STEP);
  const sentinel = useRef<HTMLDivElement>(null);

  const wanted = q !== null && q !== '';
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoad((l) => (l.status === 'ready' ? l : { status: 'loading' }));
    Promise.all([loadIndex(locale), loadNames()]).then(
      ([index, names]) => alive && setLoad({ status: 'ready', index, names }),
      () => alive && setLoad({ status: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, [wanted, locale, attempt]);

  // A new query starts on the post tab with the first 20 rows.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab('posts');
    setCount(STEP);
  }, [q]);

  const results = useMemo(() => {
    if (load.status !== 'ready' || !q) return null;
    const posts = searchPosts(load.index, q);
    const terms = findTerms(load.names, q);
    const suggestion =
      posts.length || terms.length
        ? null
        : suggest(q, [...load.index.vocab, ...load.names.map(([, term]) => term.toLowerCase())]);
    return { posts, terms, suggestion };
  }, [load, q]);

  const more = results !== null && tab === 'posts' && count < results.posts.length;
  const grow = useCallback(() => setCount((c) => c + STEP), []);
  useEffect(() => {
    const el = sentinel.current;
    if (!more || !el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) grow();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [more, count, grow]);

  if (q === null) return <div className="search-window" />;
  if (!q)
    return (
      <div className="search-window">
        <p className="search-note">{t.empty}</p>
      </div>
    );

  return (
    <div className="search-window">
      <h2 className="search-heading">{t.heading(q)}</h2>
      {load.status === 'loading' || !results ? (
        load.status === 'error' ? (
          <p className="search-note">
            {t.failed}{' '}
            <button type="button" className="list-button" onClick={() => setAttempt((n) => n + 1)}>
              {t.retry}
            </button>
          </p>
        ) : (
          <p className="search-note" role="status">
            {t.loading}
          </p>
        )
      ) : results.posts.length === 0 && results.terms.length === 0 ? (
        <div className="search-none">
          <p className="search-note">
            {t.none}
            {results.suggestion && (
              <>
                {' '}
                <button
                  type="button"
                  className="search-suggestion"
                  onClick={() => open('search', { q: results.suggestion! })}
                >
                  {t.didYouMean(results.suggestion)}
                </button>
              </>
            )}
          </p>
          <p className="search-actions">
            <button type="button" className="list-button" onClick={() => open('glossary')}>
              {t.inGlossary}
            </button>
            <button type="button" className="list-button" onClick={() => open('posts')}>
              {t.allPosts}
            </button>
          </p>
        </div>
      ) : (
        <>
          <div className="search-tabs" role="tablist" aria-label={t.tabs}>
            <button type="button" role="tab" aria-selected={tab === 'posts'} onClick={() => setTab('posts')}>
              {`${t.posts} (${results.posts.length})`}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'terms'} onClick={() => setTab('terms')}>
              {`${t.terms} (${results.terms.length})`}
            </button>
          </div>
          <div role="tabpanel" className="search-panel">
            {tab === 'posts' ? (
              <ul>
                {results.posts.slice(0, count).map((hit) => (
                  <li key={hit.path} className="search-hit" data-hit={hit.path}>
                    <WindowLink href={hit.path} windowTitle={hit.title} className="search-hit-title">
                      {hit.title}
                    </WindowLink>
                    <span className="search-hit-meta">
                      <span className="search-hit-path">{hit.path}</span>
                      <span className="search-hit-count">{t.bodyCount(hit.count)}</span>
                    </span>
                    <p className="search-hit-excerpt">
                      {hit.excerpt.before && '…'}
                      {hit.excerpt.before}
                      <mark>{hit.excerpt.match}</mark>
                      {hit.excerpt.after}
                      {hit.excerpt.after && '…'}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <ul>
                {results.terms.map(([slug, term]) => (
                  <li key={slug} className="search-term">
                    <button type="button" onClick={() => open('glossary', { term: slug })}>
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {more && <div ref={sentinel} className="search-sentinel" aria-hidden="true" />}
          </div>
        </>
      )}
    </div>
  );
}
