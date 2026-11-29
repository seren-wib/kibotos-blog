import { inject } from 'vitest';

// Requests to the `next start` of tests/build/served/setup.ts, with redirects not followed (STP 3).
export const get = (path: string) => fetch(`${inject('baseUrl')}${path}`, { redirect: 'manual' });

export async function html(path: string): Promise<string> {
  const response = await get(path);
  if (response.status !== 200) throw new Error(`${path} answered ${response.status}`);
  return response.text();
}

/** The text of the first element carrying `data-field="<name>"`, or null when there is none. */
export function field(page: string, name: string): string | null {
  const match = page.match(new RegExp(`data-field="${name}"[^>]*>([^<]*)<`));
  return match ? match[1] : null;
}

/** The href of the `a` carrying `data-neighbor="<side>"`, or null when there is none. */
export function neighbor(page: string, side: 'prev' | 'next'): string | null {
  const tag = page.match(new RegExp(`<a[^>]*data-neighbor="${side}"[^>]*>`))?.[0];
  return tag?.match(/href="([^"]*)"/)?.[1] ?? null;
}
