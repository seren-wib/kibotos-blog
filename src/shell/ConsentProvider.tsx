'use client';
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  readConsent,
  registrableDomain,
  reloadDocument,
  removeAnalyticsCookies,
  todayIso,
  writeConsent,
  type Consent,
  type CookieJar,
} from './consent';

/** `pending` is the server snapshot: the card is not in the HTML until the browser has read storage. */
export type ConsentSnapshot = Consent | 'pending';

type ConsentContextValue = {
  snapshot: ConsentSnapshot;
  choose: (choice: 'accepted' | 'rejected') => void;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

const listeners = new Set<() => void>();
let current: ConsentSnapshot = 'pending';

function browserCookies(): CookieJar {
  return {
    names() {
      if (!document.cookie) return [];
      return document.cookie
        .split(';')
        .map((part) => part.trim().split('=')[0])
        .filter((name) => name.length > 0);
    },
    remove(name, options) {
      const domain = options.domain ? `; domain=${options.domain}` : '';
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${options.path}${domain}`;
    },
  };
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== 'consent') return;
    const next = readConsent(window.localStorage, todayIso(new Date()));
    // Another tab left `accepted`. Reload so a script already running does not keep sending (SDD 4.10.12).
    if (current === 'accepted' && next !== 'accepted') {
      reloadDocument();
      return;
    }
    onStoreChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): ConsentSnapshot {
  if (typeof window === 'undefined') return 'pending';
  const next = readConsent(window.localStorage, todayIso(new Date()));
  current = next;
  return next;
}

function getServerSnapshot(): ConsentSnapshot {
  return 'pending';
}

function chooseConsent(choice: 'accepted' | 'rejected') {
  const today = todayIso(new Date());
  writeConsent(window.localStorage, choice, today);
  current = readConsent(window.localStorage, today);
  for (const listener of listeners) listener();
}

function useConsentContext(): ConsentContextValue {
  const value = useContext(ConsentContext);
  if (!value) throw new Error('useConsent must be called inside <ConsentProvider>');
  return value;
}

/**
 * `accepted` is true only after a stored acceptance is read, so ads and GA4 stay off
 * until then (SDD 4.10.12, FR-259, FR-260).
 */
export function useConsent(): { consent: Consent; accepted: boolean; choose: (choice: 'accepted' | 'rejected') => void } {
  const value = useConsentContext();
  return {
    consent: value.snapshot === 'pending' ? 'unset' : value.snapshot,
    accepted: value.snapshot === 'accepted',
    choose: value.choose,
  };
}

/** `pending` until storage has been read. The card uses this so it is absent from server HTML. */
export function useConsentSnapshot(): ConsentContextValue {
  return useConsentContext();
}

/** Shell consent state (SDD 4.10.12, 5.6.11). Wraps the window manager. */
export function ConsentProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (snapshot === 'pending' || snapshot === 'accepted') return;
    removeAnalyticsCookies(browserCookies(), registrableDomain(window.location.hostname));
  }, [snapshot]);

  return <ConsentContext.Provider value={{ snapshot, choose: chooseConsent }}>{children}</ConsentContext.Provider>;
}
