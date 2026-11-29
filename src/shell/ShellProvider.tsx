'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getDictionary, type Dictionary } from '../i18n';
import type { ShellData } from './types';
import './shell.css';
import '../styles/cursors.css';

type ShellValue = { data: ShellData; dict: Dictionary };

const ShellContext = createContext<ShellValue | null>(null);

/** Hands the shell data and the dictionary of its language down (FR-3, FR-105). */
export function ShellProvider({ data, children }: { data: ShellData; children: ReactNode }) {
  const value = useMemo(() => ({ data, dict: getDictionary(data.locale) }), [data]);
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error('shell hooks must be called inside <ShellProvider>');
  return value;
}

export const useShellData = (): ShellData => useShell().data;
export const useDictionary = (): Dictionary => useShell().dict;
