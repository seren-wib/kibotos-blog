// Playground types (SDD 4.6.4, 5.4.1).

/** The six playground languages, in the order of the language row (FR-97). */
export const LANGS = ['sql', 'html', 'javascript', 'python', 'c', 'cpp'] as const;

export type PlaygroundLang = (typeof LANGS)[number];

/** What a run gives back. `html` is a page to draw instead of text (the HTML runner). */
export type RunResult = { stdout: string; stderr: string; html?: string };

/** One language's runner. It stops and rejects with `signal.reason` once the signal aborts. */
export type Runner = (code: string, signal: AbortSignal) => Promise<RunResult>;

export const isPlaygroundLang = (value: unknown): value is PlaygroundLang =>
  typeof value === 'string' && (LANGS as readonly string[]).includes(value);
