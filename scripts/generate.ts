import path from 'node:path';
import { getPosts } from '../src/content/posts';
import { LOCALES } from '../src/content/types';
import { generateData } from './generate-data';
import { generateFeeds } from './generate-feeds';
import { generateOgImages } from './generate-og';
import { generateSearchIndex } from './generate-search-index';
import { generateSitemap } from './generate-sitemap';
import { isMain, outDir } from './lib';

// `npm run generate [-- --out <dir>]`: the static data files, feeds, sitemap and OG images under public/ (SDD 4.7.7).
// Same content, same bytes: no build time goes into any file (FR-162).
export async function generate(out: string): Promise<string[]> {
  const posts = (await Promise.all(LOCALES.map((l) => getPosts(l)))).flat();
  const cacheDir = path.resolve(process.env.OG_CACHE_DIR || '.cache/og');
  const files = [
    ...(await generateData(out)),
    ...(await generateSearchIndex(out)),
    ...(await generateFeeds(out)),
    ...(await generateSitemap(out)),
  ];
  await generateOgImages(posts, cacheDir, out);
  return files;
}

if (isMain(import.meta)) {
  const out = outDir();
  console.log(`generate: ${(await generate(out)).length} file(s) written to ${out}`);
}
