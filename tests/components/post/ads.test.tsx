import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({
  consent: 'unset' as 'unset' | 'accepted' | 'rejected',
  accepted: false,
}));

vi.mock('../../../src/shell/ConsentProvider', () => ({
  useConsent: () => ({ consent: consent.consent, accepted: consent.accepted, choose: () => {} }),
}));

import { AdSlot } from '../../../src/features/post/AdSlot';
import { _resetAds } from '../../../src/features/post/ads';

const CLIENT = 'ca-pub-0000000000000000';
const SLOT = '0000000000';

type Watch = { cb: IntersectionObserverCallback; els: Element[] };
const watches: Watch[] = [];

const stubObserver = () => {
  watches.length = 0;
  class Observer {
    entry: Watch;
    constructor(cb: IntersectionObserverCallback) {
      this.entry = { cb, els: [] };
      watches.push(this.entry);
    }
    observe(el: Element) {
      this.entry.els.push(el);
    }
    unobserve() {}
    disconnect() {
      this.entry.els = [];
    }
  }
  window.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
};

const intersect = () => {
  for (const watch of [...watches]) {
    for (const el of watch.els) {
      watch.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], {} as IntersectionObserver);
    }
  }
};

const withWidth = (el: Element, width: number) => {
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({ width, height: width, top: 0, left: 0, right: width, bottom: width, x: 0, y: 0, toJSON() {} }),
  });
};

const adScripts = () => document.querySelectorAll('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]');

beforeEach(() => {
  consent.consent = 'accepted';
  consent.accepted = true;
  vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', CLIENT);
  vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_END', SLOT);
  stubObserver();
  _resetAds();
});

afterEach(() => {
  cleanup();
  _resetAds();
  vi.unstubAllEnvs();
});

describe('AdSlot', () => {
  it('FR-259 AdSlot renders nothing unless consent is accepted', () => {
    for (const choice of ['unset', 'rejected'] as const) {
      consent.consent = choice;
      consent.accepted = false;
      const hidden = render(<AdSlot locale="kr" />);
      expect(hidden.container.innerHTML).toBe('');
      expect(adScripts()).toHaveLength(0);
      hidden.unmount();
    }

    consent.consent = 'accepted';
    consent.accepted = true;
    const shown = render(<AdSlot locale="kr" />);
    const ins = shown.container.querySelector('ins.adsbygoogle');
    expect(ins).not.toBeNull();
    expect(ins?.getAttribute('data-ad-client')).toBe(CLIENT);
    expect(ins?.getAttribute('data-ad-slot')).toBe(SLOT);
    expect(ins?.hasAttribute('data-ad-format')).toBe(false);
    expect(ins?.hasAttribute('data-full-width-responsive')).toBe(false);
    expect(adScripts()).toHaveLength(1);
    const script = adScripts()[0] as HTMLScriptElement;
    expect(script.async).toBe(true);
    expect(script.crossOrigin).toBe('anonymous');
    expect(script.src).toContain(`client=${CLIENT}`);
  });

  it('FR-229 AdSlot renders nothing without publisher and slot ids', () => {
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '');
    const { container } = render(<AdSlot locale="kr" />);
    expect(container.innerHTML).toBe('');
    expect(adScripts()).toHaveLength(0);
  });

  it('FR-228 the ad slot is preceded by the ad label', () => {
    const kr = render(<AdSlot locale="kr" />);
    const krIns = kr.container.querySelector('ins.adsbygoogle');
    expect(krIns?.parentElement?.previousElementSibling?.textContent).toBe('광고');
    kr.unmount();

    const en = render(<AdSlot locale="en" />);
    const enIns = en.container.querySelector('ins.adsbygoogle');
    expect(enIns?.parentElement?.previousElementSibling?.textContent).toBe('Advertisement');
  });

  it('FR-149 the ad is requested once, and only while its post window is shown', () => {
    const { container } = render(<AdSlot locale="kr" />);
    const frame = container.querySelector('.ad-frame')!;
    intersect();
    expect(window.adsbygoogle).toBeUndefined();

    withWidth(frame, 300);
    act(() => intersect());
    expect(window.adsbygoogle).toHaveLength(1);

    act(() => intersect());
    expect(window.adsbygoogle).toHaveLength(1);
  });

  it('FR-149 each AdSlot pushes once and the page loads one ad script', () => {
    const { container } = render(
      <>
        <AdSlot locale="kr" />
        <AdSlot locale="en" />
      </>,
    );
    const frames = [...container.querySelectorAll('.ad-frame')];
    expect(frames).toHaveLength(2);
    expect(container.querySelectorAll('ins.adsbygoogle')).toHaveLength(2);
    expect(adScripts()).toHaveLength(1);
    for (const frame of frames) withWidth(frame, 300);
    act(() => intersect());
    expect(window.adsbygoogle).toHaveLength(2);
  });

  it('FR-231 a failed ad script collapses the slot and the label', () => {
    const { container } = render(<AdSlot locale="kr" />);
    expect(container.querySelector('.ad-label')).not.toBeNull();
    act(() => {
      adScripts()[0].dispatchEvent(new Event('error'));
    });
    expect(container.querySelector('ins.adsbygoogle')).toBeNull();
    expect(container.querySelector('.ad-label')).toBeNull();
  });

  it('FR-231 setting data-ad-status unfilled keeps the label and the ins inside .ad', () => {
    const { container } = render(<AdSlot locale="kr" />);
    const ad = container.querySelector('.ad');
    const ins = container.querySelector('ins.adsbygoogle');
    expect(ad?.contains(container.querySelector('.ad-label')!)).toBe(true);
    expect(ad?.contains(ins!)).toBe(true);
    ins?.setAttribute('data-ad-status', 'unfilled');
    expect(container.querySelector('.ad:has(ins[data-ad-status="unfilled"])')).toBe(ad);
  });
});
