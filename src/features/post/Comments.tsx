'use client';
import Giscus from '@giscus/react';
import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { GISCUS } from '../../data/site';
import { giscusTerm } from './giscus';

const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
const themeHref = (mode: 'light' | 'dark') => `${location.origin}/static/giscus/${mode}.css`;

/**
 * Comment slot of a post window (SDD 4.3.7). One `@giscus/react` per window, drawn only once
 * the slot is visible (FR-73). The theme follows `<html data-theme>` (FR-111).
 */
export function Comments({ path, locale }: { path: string; locale: Locale }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<'light' | 'dark'>(() => (typeof document === 'undefined' ? 'light' : theme()));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { root: el.closest('.window-body'), rootMargin: '0px 0px 200px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const watch = new MutationObserver(() => setMode(theme()));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, []);

  return (
    <section ref={ref} className="post-comments" aria-label={getDictionary(locale).post.comments}>
      {shown && (
        <Giscus
          {...GISCUS}
          mapping="specific"
          term={giscusTerm(path)}
          strict="1"
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition="top"
          theme={themeHref(mode)}
          lang={locale === 'kr' ? 'ko' : 'en'}
          loading="lazy"
        />
      )}
    </section>
  );
}
