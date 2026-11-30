'use client';

import { useEffect } from 'react';
import { useConsent } from './ConsentProvider';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let started = false;
let script: HTMLScriptElement | null = null;

function gtag(...args: unknown[]) {
  window.dataLayer?.push(args);
}

function measurementId(given: string | undefined): string {
  const value = given !== undefined ? given : (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '');
  return value.trim();
}

/** One gtag script, then `js` and `config` once (SDD 4.10.13, FR-263). */
function startGa4(id: string) {
  if (started) return;
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id);
  const el = document.createElement('script');
  el.async = true;
  el.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(el);
  script = el;
}

export function _resetGa4() {
  started = false;
  script?.remove();
  script = null;
  delete window.dataLayer;
  delete window.gtag;
}

/**
 * GA4 for a visitor who accepted (SDD 4.10.13). No measurement id, or any other consent
 * state, leaves the document untouched (FR-260, FR-265).
 */
export function Ga4({ id }: { id?: string }) {
  const { consent } = useConsent();
  const measurement = measurementId(id);

  useEffect(() => {
    if (consent !== 'accepted' || measurement === '') return;
    startGa4(measurement);
  }, [consent, measurement]);

  return null;
}
