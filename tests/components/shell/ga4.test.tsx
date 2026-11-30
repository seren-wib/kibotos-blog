import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({
  consent: 'unset' as 'unset' | 'accepted' | 'rejected',
  accepted: false,
}));

vi.mock('../../../src/shell/ConsentProvider', () => ({
  useConsent: () => ({ consent: consent.consent, accepted: consent.accepted, choose: () => {} }),
}));

import { Ga4, _resetGa4 } from '../../../src/shell/Ga4';

const ID = 'G-TEST000000';
const scripts = () => document.querySelectorAll('script[src*="www.googletagmanager.com/gtag/js"]');

const commands = () => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>)[0]);

beforeEach(() => {
  consent.consent = 'unset';
  consent.accepted = false;
  _resetGa4();
  vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
});

afterEach(() => {
  cleanup();
  _resetGa4();
  vi.unstubAllEnvs();
});

describe('Ga4', () => {
  it('FR-260, FR-263, FR-265 Ga4 adds the gtag script only with a measurement ID and accepted consent', () => {
    expect(renderToStaticMarkup(<Ga4 id={ID} />)).toBe('');

    const hidden = render(<Ga4 id={ID} />);
    expect(scripts()).toHaveLength(0);
    expect(window.dataLayer).toBeUndefined();
    hidden.unmount();

    consent.consent = 'rejected';
    const rejected = render(<Ga4 id={ID} />);
    expect(scripts()).toHaveLength(0);
    expect(commands()).toEqual([]);
    rejected.unmount();

    consent.consent = 'accepted';
    consent.accepted = true;
    const missing = render(<Ga4 id="" />);
    expect(scripts()).toHaveLength(0);
    expect(commands()).toEqual([]);
    missing.unmount();

    const fromEnv = render(<Ga4 />);
    expect(scripts()).toHaveLength(0);
    fromEnv.unmount();

    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', ID);
    const { rerender } = render(<Ga4 />);
    expect(scripts()).toHaveLength(1);
    expect((scripts()[0] as HTMLScriptElement).src).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
    expect((scripts()[0] as HTMLScriptElement).async).toBe(true);
    expect(commands()).toEqual(['js', 'config']);
    expect(Array.from(window.dataLayer![1] as ArrayLike<unknown>)[1]).toBe(ID);
    rerender(<Ga4 />);
    expect(scripts()).toHaveLength(1);
    expect(commands()).toEqual(['js', 'config']);
  });

  it('FR-260, FR-265 the locale layout renders Ga4 inside ConsentProvider', () => {
    const source = readFileSync(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../src/app/[locale]/layout.tsx'),
      'utf8',
    );
    const open = source.indexOf('<ConsentProvider>');
    const close = source.indexOf('</ConsentProvider>');
    expect(open).toBeGreaterThanOrEqual(0);
    expect(close).toBeGreaterThan(open);
    const inside = source.slice(open, close);
    expect(inside).toContain('<Ga4 />');
    expect(inside).not.toContain('Analytics');
    expect(source.slice(close)).toContain('<Analytics />');
  });

  it('FR-263 Ga4 loads the script when consent becomes accepted', () => {
    const { rerender } = render(<Ga4 id={ID} />);
    expect(scripts()).toHaveLength(0);
    consent.consent = 'accepted';
    consent.accepted = true;
    rerender(<Ga4 id={ID} />);
    expect(scripts()).toHaveLength(1);
    expect(commands()).toEqual(['js', 'config']);
  });
});
