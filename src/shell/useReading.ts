'use client';
import { useCallback, useSyncExternalStore } from 'react';
import {
  DEFAULT_READING,
  isReadingFont,
  isReadingSize,
  READING_FONT_KEY,
  READING_SIZE_KEY,
  type ReadingFont,
  type ReadingSize,
} from './reading';

type Reading = { font: ReadingFont; size: ReadingSize };

function readStored(): Reading {
  try {
    const font = localStorage.getItem(READING_FONT_KEY);
    const size = localStorage.getItem(READING_SIZE_KEY);
    return {
      font: isReadingFont(font) ? font : DEFAULT_READING.font,
      size: isReadingSize(size) ? size : DEFAULT_READING.size,
    };
  } catch {
    return DEFAULT_READING;
  }
}

// Values live in localStorage; `memory` holds them when storage is blocked (SDD 4.2.8).
let memory: Reading | null = null;
let cached: Reading = DEFAULT_READING;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener('storage', l);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', l);
  };
};
// useSyncExternalStore needs the same object while nothing changed.
const snapshot = (): Reading => {
  const next = memory ?? readStored();
  if (next.font !== cached.font || next.size !== cached.size) cached = next;
  return cached;
};
const serverSnapshot = (): Reading => DEFAULT_READING;

function store(key: string, attr: string, value: string, patch: Partial<Reading>) {
  document.documentElement.setAttribute(attr, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    memory = { ...(memory ?? readStored()), ...patch };
  }
  listeners.forEach((l) => l());
}

/** The chosen font and size, and setters that write localStorage and `<html>` (FR-289 ~ FR-291). */
export function useReading(): Reading & { setFont: (f: ReadingFont) => void; setSize: (s: ReadingSize) => void } {
  const reading = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const setFont = useCallback((font: ReadingFont) => store(READING_FONT_KEY, 'data-reading-font', font, { font }), []);
  const setSize = useCallback((size: ReadingSize) => store(READING_SIZE_KEY, 'data-reading-size', size, { size }), []);
  return { ...reading, setFont, setSize };
}
