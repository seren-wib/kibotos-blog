'use client';
import { createContext, type ComponentType, type ReactNode } from 'react';
import type { Locale } from '../content/types';
import type { WindowAction, WindowKind, WindowState, WindowsState } from './types';

/** Screen strings the frame needs. The shell passes them from the dictionaries (`src/i18n/`). */
export type WindowLabels = {
  minimize: string;
  maximize: string;
  restore: string;
  close: string;
  loading: string;
  /** Fetch error of a route window body (SDD 4.1.2). */
  failed: string;
  retry: string;
};

export const DEFAULT_LABELS: WindowLabels = {
  minimize: 'Minimize',
  maximize: 'Maximize',
  restore: 'Restore',
  close: 'Close',
  loading: 'Loading from the server',
  failed: 'Could not load',
  retry: 'Try again',
};

export type WindowView = ComponentType<{ window: WindowState }>;

export type OpenTarget = { id: string; kind: WindowKind; path: string | null; title: string; params?: Record<string, string> };

export type WindowsContextValue = {
  state: WindowsState;
  dispatch: (action: WindowAction) => void;
  open: (kind: WindowKind, params?: Record<string, string>) => void;
  openTarget: (target: OpenTarget) => void;
  /** Asks the router again for the body of a route window that failed (SDD 4.1.2). */
  retry: (id: string) => void;
  locale: Locale;
  bodies: Record<string, ReactNode>;
  setBody: (id: string, body: ReactNode) => void;
  labels: WindowLabels;
  titleOf: (w: WindowState) => string;
  defaultIds: ReadonlySet<string>;
};

export const WindowsContext = createContext<WindowsContextValue | null>(null);
