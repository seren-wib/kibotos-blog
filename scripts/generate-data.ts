import { getGlossary, LETTERS } from '../src/content/glossary';
import { getPosts, toMeta } from '../src/content/posts';
import { LOCALES } from '../src/content/types';
import { writeOut } from './lib';

// data/<locale>/posts.json, data/glossary/<letter>.json and data/glossary/names.json (SDD 6.4).
export async function generateData(out: string): Promise<string[]> {
  const written: string[] = [];
  for (const locale of LOCALES) {
    const posts = (await getPosts(locale)).map(toMeta);
    written.push(await writeOut(out, `data/${locale}/posts.json`, JSON.stringify(posts)));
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
