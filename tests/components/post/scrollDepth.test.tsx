import { useRef, type RefObject } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({
  consent: 'unset' as 'unset' | 'accepted' | 'rejected',
  accepted: false,
}));

vi.mock('../../../src/shell/ConsentProvider', () => ({
  useConsent: () => ({ consent: consent.consent, accepted: consent.accepted, choose: () => {} }),
}));

import { useScrollDepth } from '../../../src/features/post/scrollDepth';

type Metrics = { scrollTop: number; clientHeight: number; scrollHeight: number };

function Area({ location, metrics }: { location: string; metrics: Metrics }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollDepth(ref as RefObject<HTMLElement | null>, location);
  return (
    <div
      data-scroll-area=""
      ref={(node) => {
        if (node) {
          Object.defineProperty(node, 'scrollTop', { configurable: true, get: () => metrics.scrollTop });
          Object.defineProperty(node, 'clientHeight', { configurable: true, get: () => metrics.clientHeight });
          Object.defineProperty(node, 'scrollHeight', { configurable: true, get: () => metrics.scrollHeight });
        }
        ref.current = node;
      }}
    />
  );
}

const calls = () => (window.dataLayer ?? []).filter((entry) => Array.from(entry as ArrayLike<unknown>)[0] === 'event');

beforeEach(() => {
  consent.consent = 'accepted';
  consent.accepted = true;
  vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST000000');
  window.dataLayer = [];
  window.gtag = (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
});

afterEach(() => {
  cleanup();
  delete window.gtag;
  delete window.dataLayer;
  vi.unstubAllEnvs();
});

describe('useScrollDepth', () => {
  it('FR-271 scrolling a post body to 90 percent sends one scroll event', async () => {
    const metrics = { scrollTop: 0, clientHeight: 100, scrollHeight: 200 };
    const { container } = render(<Area location="/kr/blog/dev/git/example/" metrics={metrics} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls()).toHaveLength(0);

    metrics.scrollTop = 80;
    const area = container.querySelector('[data-scroll-area]')!;
    act(() => {
      area.dispatchEvent(new Event('scroll'));
    });
    expect(calls()).toHaveLength(1);
    expect(Array.from(calls()[0] as ArrayLike<unknown>)).toEqual([
      'event',
      'scroll',
      { percent_scrolled: 90, page_location: '/kr/blog/dev/git/example/' },
    ]);

    metrics.scrollTop = 0;
    act(() => area.dispatchEvent(new Event('scroll')));
    metrics.scrollTop = 100;
    act(() => area.dispatchEvent(new Event('scroll')));
    expect(calls()).toHaveLength(1);
  });

  it('FR-271 a short post sends one scroll event when the window opens', async () => {
    const metrics = { scrollTop: 0, clientHeight: 100, scrollHeight: 80 };
    render(<Area location="/kr/blog/dev/git/short/" metrics={metrics} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls()).toHaveLength(1);
    expect(Array.from(calls()[0] as ArrayLike<unknown>)[2]).toEqual({
      percent_scrolled: 90,
      page_location: '/kr/blog/dev/git/short/',
    });
  });

  it('FR-271 two post windows each send one scroll event', async () => {
    const metrics = { scrollTop: 0, clientHeight: 100, scrollHeight: 40 };
    render(
      <>
        <Area location="/kr/blog/dev/git/one/" metrics={metrics} />
        <Area location="/kr/blog/dev/git/two/" metrics={metrics} />
      </>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const locations = calls().map((entry) => (Array.from(entry as ArrayLike<{ page_location: string }>)[2] as { page_location: string }).page_location);
    expect(locations.sort()).toEqual(['/kr/blog/dev/git/one/', '/kr/blog/dev/git/two/']);
  });

  it('FR-271 a rejected browser sends no scroll event', async () => {
    consent.consent = 'rejected';
    consent.accepted = false;
    const metrics = { scrollTop: 0, clientHeight: 100, scrollHeight: 40 };
    render(<Area location="/kr/blog/dev/git/example/" metrics={metrics} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls()).toHaveLength(0);
  });

  it('FR-265 useScrollDepth sends nothing without a measurement ID', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    const metrics = { scrollTop: 0, clientHeight: 100, scrollHeight: 40 };
    render(<Area location="/kr/blog/dev/git/example/" metrics={metrics} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls()).toHaveLength(0);
  });
});
