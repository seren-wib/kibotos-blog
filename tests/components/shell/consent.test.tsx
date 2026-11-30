import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/kr/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const reloadDocument = vi.hoisted(() => vi.fn());
vi.mock('../../../src/shell/consent', async () => {
  const actual = await vi.importActual<typeof import('../../../src/shell/consent')>('../../../src/shell/consent');
  return { ...actual, reloadDocument };
});

import { PrivacyWindow } from '../../../src/features/privacy/PrivacyWindow';
import { ConsentCard } from '../../../src/shell/ConsentCard';
import { ConsentProvider } from '../../../src/shell/ConsentProvider';
import { ShellProvider } from '../../../src/shell/ShellProvider';
import { shellData } from '../features/harness';

const purpose = '방문 분석과 광고에 쿠키를 써도 될까요?';
const details = '자세히 보기';
const accept = '수락';
const reject = '거부';

function localIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localIso(date);
}

function store(choice: 'accepted' | 'rejected', date: string) {
  localStorage.setItem('consent', JSON.stringify({ choice, date }));
}

function renderCard(locale: 'kr' | 'en' = 'kr') {
  return render(
    <ShellProvider data={shellData({ locale })}>
      <ConsentProvider>
        <ConsentCard />
      </ConsentProvider>
    </ShellProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  reloadDocument.mockClear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('ConsentCard', () => {
  it('FR-255 ConsentCard shows the purpose text, the policy link, accept and reject', () => {
    renderCard();
    expect(screen.getByText(purpose)).toBeTruthy();
    expect(screen.getByRole('link', { name: details }).getAttribute('href')).toBe('/kr/privacy/');
    expect(screen.getByRole('button', { name: accept })).toBeTruthy();
    expect(screen.getByRole('button', { name: reject })).toBeTruthy();

    cleanup();
    localStorage.clear();
    renderCard('en');
    expect(screen.getByRole('link', { name: 'See details' }).getAttribute('href')).toBe('/en/privacy/');
    expect(screen.getByRole('button', { name: 'Accept' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy();
  });

  it('FR-256 ConsentCard has no button other than accept and reject', () => {
    renderCard();
    const card = document.querySelector('.consent-card');
    expect(card).toBeTruthy();
    const names = within(card as HTMLElement)
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(names).toEqual([reject, accept]);
  });

  it('FR-257, FR-258 ConsentCard is rendered only while consent is unset', () => {
    renderCard();
    expect(screen.getByText(purpose)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: accept }));
    expect(screen.queryByText(purpose)).toBeNull();
    expect(reloadDocument).not.toHaveBeenCalled();

    localStorage.clear();
    cleanup();
    reloadDocument.mockClear();
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: reject }));
    expect(screen.queryByText(purpose)).toBeNull();
    expect(reloadDocument).not.toHaveBeenCalled();

    localStorage.clear();
    cleanup();
    store('accepted', localIso(new Date()));
    renderCard();
    expect(screen.queryByText(purpose)).toBeNull();

    localStorage.clear();
    cleanup();
    store('rejected', localIso(new Date()));
    renderCard();
    expect(screen.queryByText(purpose)).toBeNull();
  });

  it('FR-262 ConsentCard does not block the screen', () => {
    const open = vi.fn();
    render(
      <ShellProvider data={shellData()}>
        <ConsentProvider>
          <button type="button" onClick={open}>
            icon
          </button>
          <ConsentCard />
        </ConsentProvider>
      </ShellProvider>,
    );
    expect(document.querySelector('.consent-card')).toBeTruthy();
    expect(document.querySelector('[aria-modal="true"]')).toBeNull();
    expect(document.querySelector('.consent-backdrop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'icon' }));
    expect(open).toHaveBeenCalledOnce();
  });

  it('FR-270 ConsentCard shows again for a rejected choice older than one year', () => {
    store('rejected', daysAgo(366));
    renderCard();
    expect(screen.getByText(purpose)).toBeTruthy();

    cleanup();
    localStorage.clear();
    store('rejected', daysAgo(364));
    renderCard();
    expect(screen.queryByText(purpose)).toBeNull();

    cleanup();
    localStorage.clear();
    store('accepted', daysAgo(366));
    renderCard();
    expect(screen.queryByText(purpose)).toBeNull();
  });
});

describe('PrivacyWindow consent reset', () => {
  it('FR-261 choosing again from the policy window clears the stored choice and reloads', () => {
    store('accepted', localIso(new Date()));
    render(
      <ShellProvider data={shellData()}>
        <PrivacyWindow />
      </ShellProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: '동의 다시 선택' }));
    expect(localStorage.getItem('consent')).toBeNull();
    expect(reloadDocument).toHaveBeenCalledOnce();
  });

  it('SDD 4.10.12 another tab leaving accepted reloads this document', () => {
    store('accepted', localIso(new Date()));
    renderCard();
    expect(screen.queryByText(purpose)).toBeNull();

    localStorage.removeItem('consent');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'consent' }));
    });
    expect(reloadDocument).toHaveBeenCalledOnce();
  });
});
