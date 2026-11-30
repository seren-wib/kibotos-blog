'use client';

import { useEffect, type RefObject } from 'react';
import { useConsent } from '../../shell/ConsentProvider';

/**
 * True when the visible bottom has reached `ratio` of the scroll height.
 * A body that does not scroll has already been read (FR-271).
 */
export function reachedDepth(scrollTop: number, clientHeight: number, scrollHeight: number, ratio: number): boolean {
  if (scrollHeight <= clientHeight) return true;
  return scrollTop + clientHeight >= scrollHeight * ratio;
}

/** One GA4 scroll event per post window, at 90 percent, and only after consent (SDD 4.10.13, FR-271). */
export function useScrollDepth(area: RefObject<HTMLElement | null>, location: string) {
  const { accepted } = useConsent();

  useEffect(() => {
    const id = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '').trim();
    const el = area.current;
    if (!accepted || !id || !el) return;
    let sent = false;
    const send = () => {
      if (sent || !reachedDepth(el.scrollTop, el.clientHeight, el.scrollHeight, 0.9)) return;
      sent = true;
      window.gtag?.('event', 'scroll', { percent_scrolled: 90, page_location: location });
    };
    send();
    el.addEventListener('scroll', send);
    return () => el.removeEventListener('scroll', send);
  }, [accepted, area, location]);
}
