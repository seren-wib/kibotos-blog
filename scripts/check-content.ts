import { existsSync } from 'node:fs';
import path from 'node:path';
import { getGlossary } from '../src/content/glossary';
import { compilePost } from '../src/content/mdx';
import { _contentDir, loadPosts } from '../src/content/posts';
import { getTree } from '../src/content/tree';
import { ContentCheckError, formatError, LOCALES, type ContentError } from '../src/content/types';
import { isMain } from './lib';

const IMAGE_REF = /\/static\/images\/[^\s)"'>]+/g;

async function gather(run: () => Promise<unknown>, into: ContentError[], file: string) {
  try {
    await run();
  } catch (error) {
    if (error instanceof ContentCheckError) into.push(...error.errors);
    else into.push({ file, message: (error as Error).message });
  }
}

// Every check of SDD 4.7.6 over the whole content folder. Never throws; the first error does not stop the rest.
// Not yet checked: site links in post bodies (needs the redirect table, src/redirects/) and notices (order 3).
export async function collectErrors(): Promise<ContentError[]> {
  let dir: string;
  try {
    dir = _contentDir();
  } catch (error) {
    return [{ file: 'CONTENT_DIR', message: (error as Error).message }];
  }
  const errors: ContentError[] = [];
  // Frontmatter values and types (FR-170, DR-7), duplicate slugs (FR-171).
  const { posts, errors: postErrors } = await loadPosts();
  errors.push(...postErrors);
  // Glossary lines (FR-137).
  let glossaryOk = true;
  await gather(
    async () => {
      try {
        await getGlossary();
      } catch (error) {
        glossaryOk = false;
        throw error;
      }
    },
    errors,
    'glossary',
  );
  if (!postErrors.length) for (const locale of LOCALES) await gather(() => getTree(locale), errors, 'category-tree.json');
  else if (!existsSync(path.join(dir, 'category-tree.json'))) {
    errors.push({ file: 'category-tree.json', message: 'the category tree file is missing' });
  }
  for (const post of LOCALES.flatMap((l) => posts[l])) {
    // Images under the content folder's images/ (FR-66).
    for (const ref of new Set(post.body.match(IMAGE_REF) ?? [])) {
      if (!existsSync(path.join(dir, 'images', ref.slice('/static/images/'.length)))) {
        errors.push({ file: post.filePath, message: `image not in the content folder: ${ref}` });
      }
    }
    // mdx syntax and glossary links (FR-139). Needs the glossary.
    if (glossaryOk) await gather(() => compilePost(post), errors, post.filePath);
  }
  const seen = new Set<string>();
  return errors.filter((e) => {
    const key = formatError(e);
    return seen.has(key) ? false : (seen.add(key), true);
  });
}

if (isMain(import.meta)) {
  const errors = await collectErrors();
  if (errors.length) {
    for (const e of errors) console.error(formatError(e));
    console.error(`check:content: ${errors.length} error(s)`);
    process.exit(1);
  }
  const { posts } = await loadPosts();
  const { terms } = await getGlossary();
  console.log(`check:content: ${posts.kr.length} kr posts, ${posts.en.length} en posts, ${terms.length} terms, no errors`);
}
