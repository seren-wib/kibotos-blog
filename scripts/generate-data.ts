import { getGlossary, LETTERS } from '../src/content/glossary';
import { getNotices } from '../src/content/notices';
import { getPosts, toMeta } from '../src/content/posts';
import { LOCALES } from '../src/content/types';
import { shellDataFile } from '../src/shell/builtData';
import { buildShellData } from '../src/shell/data';
import { writeOut } from './lib';

// data/<locale>/posts.json, data/<locale>/shell.json, data/<locale>/notices.json, data/glossary/<letter>.json and data/glossary/names.json (SDD 6.4).
// shell.json is what the shell layout reads on a request, so the server needs no content folder (SDD 4.2.1).
export async function generateData(out: string): Promise<string[]> {
  const written: string[] = [];
  for (const locale of LOCALES) {
    const posts = (await getPosts(locale)).map(toMeta);
    const notices = await getNotices(locale);
    written.push(await writeOut(out, `data/${locale}/posts.json`, JSON.stringify(posts)));
    written.push(await writeOut(out, `data/${locale}/notices.json`, JSON.stringify(notices)));
    written.push(await writeOut(out, shellDataFile(locale), JSON.stringify(await buildShellData(locale))));
  }
  const { terms } = await getGlossary();
  for (const letter of LETTERS) {
    const section = terms
      .filter((t) => t.letter === letter)
      .map(({ slug, term, categories, ko, en }) => ({ slug, term, categories, ko, en }));
    written.push(await writeOut(out, `data/glossary/${letter}.json`, JSON.stringify(section)));
  }
  const names = terms.map((t) => [t.slug, t.term, t.letter]);
  written.push(await writeOut(out, 'data/glossary/names.json', JSON.stringify(names)));
  return written;
}
