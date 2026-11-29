'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Dictionary } from '../../i18n';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import type { FeedRef } from '../../shell/types';
import { parseFeed, type FeedItem } from './parseFeed';
import './rss.css';
import { FetchError } from '../states/FetchError';

const PREVIEW = 5;
const SHOWN_MS = 2000;

type Preview = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: FeedItem[] };

// The page's origin in the browser; the server HTML has none, so it shows the path (SDD 4.6.2).
const noSubscribe = () => () => {};
const useOrigin = () =>
  useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => '',
  );

const nameOf = (feed: FeedRef, t: Dictionary['rss'], language: Dictionary['language']) =>
  feed.tag ? t.tag(feed.label) : t.all(language[feed.locale]);

/** The failed preview: the shared fetch error text and a retry button (4.1.2). */
function PreviewError({ t, onRetry }: { t: Dictionary['rss']; onRetry: () => void }) {
  return (
    <p className="rss-note" role="alert">
      <FetchError inline message={t.failed} retry={t.retry} onRetry={onRetry} />
    </p>
  );
}

function CopyAddress({ address, label, t }: { address: string; label: string; t: Dictionary['rss'] }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      // No clipboard permission: the address stays selectable by hand.
    }
  };

  return (
    <button type="button" className="rss-button" aria-label={`${copied ? t.copied : t.copy}: ${label}`} onClick={copy}>
      {copied ? t.copied : t.copy}
    </button>
  );
}

/**
 * RSS window (SDD 4.6.2, 7.9): the full feed of each language and this language's tag feeds, each
 * with its absolute address and a copy button (FR-92, FR-93). Choosing a feed fetches its XML and
 * shows its 5 latest items; nothing is fetched before that (FR-94).
 */
export function RssWindow() {
  const { feeds } = useShellData();
  const dict = useDictionary();
  const t = dict.rss;
  const origin = useOrigin();
  const [chosen, setChosen] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Record<string, Preview>>({});
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const fetchFeed = useCallback((feed: FeedRef) => {
    setPreviews((p) => ({ ...p, [feed.id]: { status: 'loading' } }));
    fetch(feed.url)
      .then((res) => {
        if (!res.ok) throw new Error(`${feed.url} answered ${res.status}`);
        return res.text();
      })
      .then(
        (xml) => alive.current && setPreviews((p) => ({ ...p, [feed.id]: { status: 'ready', items: parseFeed(xml, PREVIEW) } })),
        () => alive.current && setPreviews((p) => ({ ...p, [feed.id]: { status: 'error' } })),
      );
  }, []);

  const choose = (feed: FeedRef) => {
    setChosen(feed.id);
    const known = previews[feed.id];
    if (!known || known.status === 'error') fetchFeed(feed);
  };

  const current = feeds.find((f) => f.id === chosen) ?? null;
  const preview = current ? previews[current.id] : undefined;

  return (
    <div className="rss-window">
      <ul className="rss-feeds" aria-label={t.feeds}>
        {feeds.map((feed) => {
          const name = nameOf(feed, t, dict.language);
          const address = `${origin}${feed.url}`;
          return (
            <li key={feed.id} data-feed={feed.id} data-url={feed.url} className={feed.id === chosen ? 'is-chosen' : undefined}>
              <button type="button" className="rss-name" aria-pressed={feed.id === chosen} onClick={() => choose(feed)}>
                {name}
              </button>
              <code className="rss-address">{address}</code>
              <CopyAddress address={address} label={name} t={t} />
            </li>
          );
        })}
      </ul>
      <section className="rss-preview" aria-label={t.preview} aria-live="polite">
        <h2 className="rss-heading">{current ? `${t.preview} · ${nameOf(current, t, dict.language)}` : t.preview}</h2>
        {!current || !preview ? (
          <p className="rss-note">{t.choose}</p>
        ) : preview.status === 'loading' ? (
          <p className="rss-note">{t.loading}</p>
        ) : preview.status === 'error' ? (
          <PreviewError t={t} onRetry={() => fetchFeed(current)} />
        ) : preview.items.length === 0 ? (
          <p className="rss-note">{t.empty}</p>
        ) : (
          <ol className="rss-items">
            {preview.items.map((item) => (
              <li key={item.link || item.title}>
                <a href={item.link}>{item.title}</a>
                <time dateTime={item.date}>{item.date}</time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
