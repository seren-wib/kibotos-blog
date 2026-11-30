'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import { useConsent } from '../../shell/ConsentProvider';
import { adConfig, adsFailed, ensureAdScript, requestAd, subscribeAds } from './ads';
import './post.css';

/**
 * Square ad at the end of a post (SDD 4.10.9, 7.17). Nothing is drawn until the visitor
 * has accepted and both ids are set, and a failed script removes the slot (FR-259, FR-229, FR-231).
 */
export function AdSlot({ locale }: { locale: Locale }) {
  const { accepted } = useConsent();
  const failed = useSyncExternalStore(subscribeAds, adsFailed, () => false);
  const config = adConfig();
  const frameRef = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);
  const shown = accepted && config !== null && !failed;
  const client = config?.client ?? '';

  useEffect(() => {
    if (!shown || client === '') return;
    ensureAdScript(client);
  }, [shown, client]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!shown || !frame) return;
    const observer = new IntersectionObserver((entries) => {
      if (pushed.current) return;
      if (!entries.some((entry) => entry.isIntersecting)) return;
      // A minimized window lays this out at width 0. Requesting then makes AdSense error (SDD 4.10.9).
      if (frame.getBoundingClientRect().width <= 0) return;
      pushed.current = true;
      requestAd();
      observer.disconnect();
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [shown]);

  if (!shown || !config) return null;

  return (
    <div className="ad">
      <p className="ad-label">{getDictionary(locale).post.ad}</p>
      <div className="ad-frame" ref={frameRef}>
        <ins className="adsbygoogle" data-ad-client={config.client} data-ad-slot={config.slot} />
      </div>
    </div>
  );
}
