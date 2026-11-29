import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Analytics } from '../../../src/shell/Analytics';

afterEach(cleanup);

describe('Analytics', () => {
  it('FR-175 puts the Cloudflare beacon script in with the token, deferred and following pushState', () => {
    const { container } = render(<Analytics token="test-token" />);
    const script = container.querySelector('script')!;
    expect(script.getAttribute('src')).toBe('https://static.cloudflareinsights.com/beacon.min.js');
    expect(script.hasAttribute('defer')).toBe(true);
    expect(JSON.parse(script.getAttribute('data-cf-beacon')!)).toEqual({ token: 'test-token', spa: true });
  });

  it('FR-175 puts nothing in without a token (local, CI)', () => {
    const { container } = render(<Analytics token={undefined} />);
    expect(container.innerHTML).toBe('');
  });
});
