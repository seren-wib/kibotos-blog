type Phase = 'idle' | 'loading' | 'loaded' | 'failed';

let phase: Phase = 'idle';
let script: HTMLScriptElement | null = null;
const listeners = new Set<() => void>();

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Publisher id and the end-of-post slot. Either one missing means no ad (FR-229). */
export function adConfig(): { client: string; slot: string } | null {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim();
  const slot = (process.env.NEXT_PUBLIC_ADSENSE_SLOT_END ?? '').trim();
  if (!client || !slot) return null;
  return { client, slot };
}

export function subscribeAds(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True after the shared ad script fails. Loading does not change this snapshot. */
export function adsFailed(): boolean {
  return phase === 'failed';
}

function fail() {
  if (phase === 'failed') return;
  phase = 'failed';
  for (const listener of listeners) listener();
}

/**
 * One AdSense script for the document (SDD 4.10.9). The first slot appends it.
 * A later slot sees the same phase and does not append another.
 */
export function ensureAdScript(client: string) {
  if (phase !== 'idle') return;
  phase = 'loading';
  const el = document.createElement('script');
  el.async = true;
  el.crossOrigin = 'anonymous';
  el.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
  el.addEventListener('load', () => {
    if (phase === 'loading') phase = 'loaded';
  });
  el.addEventListener('error', () => fail());
  document.head.appendChild(el);
  script = el;
}

/** Ask AdSense to fill one slot. The queue stays absent until the first request. */
export function requestAd() {
  const queue = (window.adsbygoogle = window.adsbygoogle ?? []);
  queue.push({});
}

export function _resetAds() {
  script?.remove();
  script = null;
  phase = 'idle';
  delete window.adsbygoogle;
}
