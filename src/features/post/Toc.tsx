'use client';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Heading, Locale } from '../../content/types';
import { getDictionary } from '../../i18n';

const PHONE = '(max-width: 640px)';

/** The element of `id` inside `scope`. Ids come from rehype-slug and may hold any letter. */
const byId = (scope: Element | null | undefined, id: string) =>
  scope?.querySelector(`[id="${id.replace(/["\\]/g, '\\$&')}"]`) ?? null;

/**
 * Table of contents of a post window (SDD 4.3.5, 7.6.1): h2 and h3 of the body.
 * A click scrolls inside this window, and the section being read is highlighted (FR-59 ~ FR-61).
 * Heading ids repeat when two post windows show the same post, so lookups stay inside `.post`.
 */
export function Toc({ headings, locale }: { headings: Heading[]; locale: Locale }) {
  const items = headings.filter((h) => h.depth === 2 || h.depth === 3);
  const t = getDictionary(locale).post;
  const ref = useRef<HTMLDetailsElement>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const root = ref.current;
    const post = root?.closest('.post');
    if (!root || !post) return;
    // On a phone the list is a closed box above the body (SDD 7.6).
    if (window.matchMedia(PHONE).matches) root.open = false;

    const targets = items
      .map((h) => byId(post, h.id))
      .filter((el): el is Element => el !== null);
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // The first heading in document order that is in the reading band.
        const first = targets.find((el) => visible.has(el.id));
        if (first) setCurrent(first.id);
      },
      // The window scroll area, not the document (SDD 4.3.5). The top third is the reading band.
      { root: root.closest('.window-body'), rootMargin: '0px 0px -66% 0px' },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // items comes from the build and does not change while the window is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) return null;

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = byId(e.currentTarget.closest('.post'), id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setCurrent(id);
  };

  return (
    <details className="post-toc" ref={ref} open>
      <summary className="post-toc-summary">{t.toc}</summary>
      <nav aria-label={t.toc}>
        <ol>
          {items.map((h) => (
            <li key={h.id} data-depth={h.depth}>
              <a href={`#${h.id}`} aria-current={current === h.id ? 'true' : undefined} onClick={(e) => go(e, h.id)}>
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
