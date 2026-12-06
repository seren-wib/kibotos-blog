import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { profile } from '../../../src/data/profile';
import { ProfileWindow } from '../../../src/features/profile/ProfileWindow';
import { getDictionary } from '../../../src/i18n';
import { setup, shellData, stubMedia } from '../features/harness';

const kr = getDictionary('kr');
const en = getDictionary('en');

beforeEach(stubMedia);
afterEach(cleanup);

const tab = (name: string) => screen.getByRole('tab', { name });
const panel = () => screen.getByRole('tabpanel');

describe('ProfileWindow', () => {
  it('FR-95, NFR-14 has a tablist of four tab buttons, the intro tab first', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    const tabs = within(screen.getByRole('tablist')).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual([kr.profile.intro, kr.profile.interests, kr.profile.skills, kr.profile.contact]);
    for (const t of tabs) expect(t.tagName).toBe('BUTTON');
    expect(tab(kr.profile.intro).getAttribute('aria-selected')).toBe('true');
    expect(panel().textContent).toContain(profile.kr.intro[0]);
  });

  it('FR-95 clicking a tab shows that tab only', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    fireEvent.click(tab(kr.profile.skills));
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    expect(tab(kr.profile.skills).getAttribute('aria-selected')).toBe('true');
    expect(tab(kr.profile.intro).getAttribute('aria-selected')).toBe('false');
    for (const skill of profile.kr.skills) expect(panel().textContent).toContain(skill);
    expect(panel().textContent).not.toContain(profile.kr.intro[0]);
    expect(panel().getAttribute('aria-labelledby')).toBe(tab(kr.profile.skills).id);
  });

  it('FR-95 the arrow keys move between the tabs', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    fireEvent.keyDown(tab(kr.profile.intro), { key: 'ArrowRight' });
    expect(tab(kr.profile.interests).getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab(kr.profile.interests));
    fireEvent.keyDown(tab(kr.profile.interests), { key: 'ArrowLeft' });
    fireEvent.keyDown(tab(kr.profile.intro), { key: 'ArrowLeft' });
    expect(tab(kr.profile.contact).getAttribute('aria-selected')).toBe('true');
  });

  it('FR-96 the contact tab has the GitHub, LinkedIn, email, RSS and portfolio links of the profile data', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    fireEvent.click(tab(kr.profile.contact));
    const links = within(panel()).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      profile.kr.contact.github,
      profile.kr.contact.linkedin,
      `mailto:${profile.kr.contact.email}`,
      profile.kr.contact.rss,
      profile.kr.contact.portfolio,
    ]);
    expect(profile.kr.contact.rss).toBe('/feed.xml');
    expect(profile.en.contact.rss).toBe('/en/feed.xml');
    expect(profile.kr.contact.portfolio).toBe('/kr/blog/portfolio/projects/portfolio/');
    expect(profile.en.contact.portfolio).toBe('/kr/blog/portfolio/projects/portfolio/');
  });

  it('FR-96 the tab row links the portfolio on every tab, outside the tablist', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    const link = screen.getByRole('link', { name: kr.profile.portfolio });
    expect(link.getAttribute('href')).toBe(profile.kr.contact.portfolio);
    expect(within(screen.getByRole('tablist')).queryByRole('link')).toBeNull();
    expect(within(panel()).queryByRole('link')).toBeNull();
    fireEvent.click(tab(kr.profile.skills));
    expect(screen.getByRole('link', { name: kr.profile.portfolio })).toBe(link);
  });

  it('FR-96 the English tab row names the portfolio link in English', () => {
    setup(<ProfileWindow />, shellData({ locale: 'en' }), '/en/about/');
    expect(screen.getByRole('link', { name: en.profile.portfolio }).getAttribute('href')).toBe(profile.en.contact.portfolio);
  });

  it('FR-95 the English window draws the English profile', () => {
    setup(<ProfileWindow />, shellData({ locale: 'en' }), '/en/about/');
    expect(tab(en.profile.intro).getAttribute('aria-selected')).toBe('true');
    expect(panel().textContent).toContain(profile.en.intro[0]);
  });

  it('FR-95 the window shows the site logo', () => {
    setup(<ProfileWindow />, shellData(), '/kr/about/');
    expect(document.querySelector('.profile-window img')?.getAttribute('src')).toBe('/logo.png');
  });
});
