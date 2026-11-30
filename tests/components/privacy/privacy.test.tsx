import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/kr/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { collected } from '../../../src/data/privacy/collected';
import { PRIVACY_UPDATED } from '../../../src/data/privacy/policy';
import { SITE } from '../../../src/data/site';
import { InfoDialog } from '../../../src/features/info/InfoDialog';
import { PrivacyWindow } from '../../../src/features/privacy/PrivacyWindow';
import { en } from '../../../src/i18n/en';
import { kr } from '../../../src/i18n/kr';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import type { WindowState } from '../../../src/windows/types';
import { shellData } from '../features/harness';

afterEach(cleanup);

function makeInfoWindow(params?: Record<string, string>): WindowState {
  return {
    id: 'info',
    kind: 'info',
    path: null,
    title: 'window.info',
    status: 'ready',
    minimized: false,
    maximized: false,
    rect: { x: 0, y: 0, w: 460, h: 280 },
    restore: null,
    z: 1,
    entry: false,
    meta: null,
    params,
  };
}

describe('InfoDialog', () => {
  it('FR-214 site info dialog shows logo, site name, description, repo link and font license', () => {
    render(
      <ShellProvider data={shellData()}>
        <InfoDialog window={makeInfoWindow({ subject: 'site' })} />
      </ShellProvider>,
    );
    expect(document.querySelector('img[src="/logo.png"]')).toBeTruthy();
    expect(screen.getByText(SITE.name)).toBeTruthy();
    expect(screen.getByText(kr.info.description)).toBeTruthy();
    const repoLink = screen.getByRole('link', { name: new RegExp(SITE.repoUrl.replace('https://', '')) });
    expect(repoLink.getAttribute('href')).toBe(SITE.repoUrl);
    expect(screen.getByText(/Galmuri11.*DotGothic16.*OFL|OFL/)).toBeTruthy();
  });

  it('FR-219 icon properties dialog shows name, folder kind, path and post count for a folder icon', () => {
    render(
      <ShellProvider data={shellData()}>
        <InfoDialog window={makeInfoWindow({ subject: 'icon', iconId: 'dev' })} />
      </ShellProvider>,
    );
    expect(screen.getByText('개발')).toBeTruthy();
    expect(screen.getByText(kr.info.kindFolder)).toBeTruthy();
    expect(screen.getByText('/kr/blog/dev/')).toBeTruthy();
    expect(screen.getByText(kr.count.posts(3))).toBeTruthy();
  });

  it('FR-219 icon properties dialog shows name, window kind and path for a fixed desktop icon', () => {
    render(
      <ShellProvider data={shellData({ locale: 'en' })}>
        <InfoDialog window={makeInfoWindow({ subject: 'icon', iconId: 'glossary' })} />
      </ShellProvider>,
    );
    expect(screen.getByText(en.desktop.glossary)).toBeTruthy();
    expect(screen.getByText(en.info.kindWindow)).toBeTruthy();
    expect(screen.getByText('/en/glossary/')).toBeTruthy();
  });
});

describe('PrivacyWindow', () => {
  it('FR-250, FR-251, FR-252, FR-254, FR-268 renders all 10 sections, collected table, ads link, giscus paragraph and updated date', () => {
    render(
      <ShellProvider data={shellData()}>
        <PrivacyWindow />
      </ShellProvider>,
    );
    expect(screen.getByText(PRIVACY_UPDATED)).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(10);

    for (const item of collected) {
      expect(screen.getByText(item.tool.kr)).toBeTruthy();
    }

    const adsLink = screen.getByRole('link', { name: /google\.com\/settings\/ads/i });
    expect(adsLink.getAttribute('href')).toBe('https://www.google.com/settings/ads');

    const text = document.body.textContent ?? '';
    expect(text).toContain('giscus');
    expect(text).toContain('GitHub');
  });

  it('FR-249 English privacy policy has 10 sections and contains no Hangul', () => {
    const { container } = render(
      <ShellProvider data={shellData({ locale: 'en' })}>
        <PrivacyWindow />
      </ShellProvider>,
    );
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(10);
    expect(/\p{Script=Hangul}/u.test(container.textContent ?? '')).toBe(false);
  });
});
