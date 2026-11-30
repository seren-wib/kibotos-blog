#!/usr/bin/env node
// PostSync cache purge (SDD 4.9.9, FR-277). Purges the zone, then requests each sitemap
// address and the fixed static data files once, on WARM_ORIGIN or else SITE_URL.
// A failed purge exits non-zero and does not warm. A failed warm request is a warning.
import { isDirect } from './build/direct.mjs';

// Locales are kr and en (DR-1). Glossary letters match src/content/glossary.ts LETTERS.
// Tag feeds and per-post OG images (SDD 4.7.7) are named from content, which this job
// does not have. Post HTML is warmed because those addresses are in the sitemap.
const LOCALES = ['kr', 'en'];
const LETTERS = ['0-9', ...'abcdefghijklmnopqrstuvwxyz'];

/** Fixed SDD 4.7.7 paths, including sitemap.xml. */
export function staticDataPaths() {
  /** @type {string[]} */
  const paths = [];
  for (const locale of LOCALES) {
    for (const name of ['posts.json', 'shell.json', 'search.json', 'notices.json']) {
      paths.push(`/data/${locale}/${name}`);
    }
  }
  paths.push('/data/glossary/names.json');
  for (const letter of LETTERS) paths.push(`/data/glossary/${letter}.json`);
  paths.push('/feed.xml', '/en/feed.xml', '/sitemap.xml');
  return paths;
}

/**
 * @param {string} value
 */
function decodeXml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'");
}

/**
 * @param {string} loc
 * @param {string} origin
 */
function pathnameOf(loc, origin) {
  const url = new URL(loc, `${origin}/`);
  return `${url.pathname}${url.search}`;
}

/**
 * @param {string} xml
 * @param {string} origin
 * @returns {string[]}
 */
function sitemapPaths(xml, origin) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => pathnameOf(decodeXml(match[1].trim()), origin));
}

/**
 * @param {Record<string, string | undefined>} env
 */
function warmOrigin(env) {
  const raw = (env.WARM_ORIGIN || env.SITE_URL || '').trim();
  if (!raw) return '';
  return new URL(raw).origin;
}

/**
 * @param {typeof fetch} doFetch
 * @param {string} url
 * @param {RequestInit} [init]
 */
async function send(doFetch, url, init) {
  return doFetch(url, init);
}

/**
 * @param {{
 *   env: Record<string, string | undefined>,
 *   fetch: typeof fetch,
 *   warn?: (line: string) => void,
 * }} options
 * @returns {Promise<number>}
 */
export async function purgeAndWarm({ env, fetch: doFetch, warn = console.warn }) {
  const token = env.CLOUDFLARE_API_TOKEN ?? '';
  const zone = env.CLOUDFLARE_ZONE_ID ?? '';
  const origin = warmOrigin(env);
  if (!token || !zone) {
    console.error('purge: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID are required');
    return 1;
  }
  if (!origin) {
    console.error('purge: WARM_ORIGIN or SITE_URL is required');
    return 1;
  }

  const purgeUrl = `https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zone)}/purge_cache`;
  let purgeResponse;
  try {
    purgeResponse = await send(doFetch, purgeUrl, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ purge_everything: true }),
    });
  } catch (error) {
    console.error(`purge: cache purge failed (${error instanceof Error ? error.message : String(error)})`);
    return 1;
  }
  let success = false;
  try {
    const body = await purgeResponse.json();
    success = body?.success === true;
  } catch {
    success = false;
  }
  if (!purgeResponse.ok || !success) {
    console.error(`purge: cache purge failed (${purgeResponse.status})`);
    return 1;
  }

  /** @type {string[]} */
  const queue = ['/sitemap.xml'];
  const seen = new Set(queue);
  const add = (pathname) => {
    if (seen.has(pathname)) return;
    seen.add(pathname);
    queue.push(pathname);
  };

  const sitemapUrl = `${origin}/sitemap.xml`;
  try {
    const response = await send(doFetch, sitemapUrl, { method: 'GET' });
    if (!response.ok) warn(`warning: warm failed ${sitemapUrl} (${response.status})`);
    else {
      for (const pathname of sitemapPaths(await response.text(), origin)) add(pathname);
    }
  } catch (error) {
    warn(`warning: warm failed ${sitemapUrl} (${error instanceof Error ? error.message : String(error)})`);
  }
  for (const pathname of staticDataPaths()) add(pathname);

  for (const pathname of queue) {
    if (pathname === '/sitemap.xml') continue;
    const url = `${origin}${pathname}`;
    try {
      const response = await send(doFetch, url, { method: 'GET' });
      if (!response.ok) warn(`warning: warm failed ${url} (${response.status})`);
      else await response.arrayBuffer();
    } catch (error) {
      warn(`warning: warm failed ${url} (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  return 0;
}

if (isDirect(import.meta)) {
  try {
    process.exit(await purgeAndWarm({ env: process.env, fetch: globalThis.fetch }));
  } catch (error) {
    console.error(`purge: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
