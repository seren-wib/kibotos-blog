'use client';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { moonHit } from './geometry';
import { readTheme, readView } from './view';

const CLICKS_FOR_RABBIT = 5;

type SceneValue = { rabbit: boolean; moonClick: (point: { x: number; y: number }) => void };

const NONE: SceneValue = { rabbit: false, moonClick: () => {} };
const SceneContext = createContext<SceneValue>(NONE);

/**
 * Holds the moon click count and the rabbit in memory only, so a reload clears them (SDD 4.11.6).
 * It wraps both `Backdrop` and `ShellProvider` so the desktop can reach the backdrop.
 */
export function SceneProvider({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  const moonClick = useCallback((point: { x: number; y: number }) => {
    if (moonHit(point, readView(), readTheme())) setClicks((n) => n + 1);
  }, []);
  const value = useMemo(() => ({ rabbit: clicks >= CLICKS_FOR_RABBIT, moonClick }), [clicks, moonClick]);
  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}

/** Scene state for the desktop and the backdrop. Outside a provider it does nothing. */
export const useScene = (): SceneValue => useContext(SceneContext);
