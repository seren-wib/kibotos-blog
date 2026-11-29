import { generateData } from './generate-data';
import { generateFeeds } from './generate-feeds';
import { generateSearchIndex } from './generate-search-index';
import { generateSitemap } from './generate-sitemap';
import { isMain, outDir } from './lib';

// `npm run generate [-- --out <dir>]`: the static data files, feeds and sitemap under public/ (SDD 4.7.7).
// Same content, same bytes: no build time goes into any file (FR-162).
// Not yet: notices.json (order 3) and share card images (order 4).
export async function generate(out: string): Promise<string[]> {
  return [
    ...(await generateData(out)),
    ...(await generateSearchIndex(out)),
    ...(await generateFeeds(out)),
    ...(await generateSitemap(out)),
  ];
}

if (isMain(import.meta)) {
  const out = outDir();
  console.log(`generate: ${(await generate(out)).length} file(s) written to ${out}`);
}
