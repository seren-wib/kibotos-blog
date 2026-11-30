'use client';

import { createContext, useContext, type ReactNode } from 'react';

export type Consent = 'unset' | 'accepted' | 'rejected';

export type ConsentValue = {
  consent: Consent;
  accepted: boolean;
  choose: (choice: 'accepted' | 'rejected') => void;
};

const UNSET: ConsentValue = { consent: 'unset', accepted: false, choose: () => {} };

const ConsentContext = createContext<ConsentValue>(UNSET);

/**
 * Ads and GA4 read this (SDD 5.6.11). The card, storage and reload belong to the consent
 * slice. With no provider above, the choice stays unset so a post still renders.
 */
export function useConsent(): ConsentValue {
  return useContext(ConsentContext);
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  return <ConsentContext.Provider value={UNSET}>{children}</ConsentContext.Provider>;
}
