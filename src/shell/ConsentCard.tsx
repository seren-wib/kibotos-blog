'use client';
import { useEffect, useRef } from 'react';
import { useDictionary, useShellData } from './ShellProvider';
import { useConsentSnapshot } from './ConsentProvider';

/**
 * Fixed card above the taskbar, shown only before a choice (SDD 7.20, FR-255 ~ FR-258, FR-262, FR-270).
 * No backdrop, so the desktop stays usable.
 */
export function ConsentCard() {
  const { snapshot, choose } = useConsentSnapshot();
  const { locale } = useShellData();
  const dict = useDictionary();
  const ref = useRef<HTMLDivElement>(null);
  const visible = snapshot === 'unset';

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!el) {
      root.style.removeProperty('--consent-card-height');
      return;
    }
    const apply = () => root.style.setProperty('--consent-card-height', `${el.offsetHeight}px`);
    apply();
    if (typeof ResizeObserver === 'undefined') {
      return () => root.style.removeProperty('--consent-card-height');
    }
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--consent-card-height');
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="consent-card" ref={ref}>
      <p>
        <span>{dict.consent.purpose}</span> <a href={`/${locale}/privacy/`}>{dict.consent.details}</a>
      </p>
      <div className="consent-card-actions">
        <button type="button" onClick={() => choose('rejected')}>
          {dict.consent.reject}
        </button>
        <button type="button" onClick={() => choose('accepted')}>
          {dict.consent.accept}
        </button>
      </div>
    </div>
  );
}
