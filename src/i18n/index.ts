import type { Locale } from '../content/types';
import { en } from './en';
import { kr } from './kr';
import type { Dictionary } from './types';

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { kr, en };

/** The screen strings of a language (SDD 5.3.4, FR-105). */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
