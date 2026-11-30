import { existsSync } from 'node:fs';
import path from 'node:path';
import { match } from 'path-to-regexp';
import { getGlossary } from '../src/content/glossary';
import { compilePost } from '../src/content/mdx';
import { getNotices } from '../src/content/notices';
import { _contentDir, loadPosts } from '../src/content/posts';
import { getTree } from '../src/content/tree';
import { ContentCheckError, formatError, LOCALES, type ContentError, type Post } from '../src/content/types';
import { legacyRedirects } from '../src/redirects/legacy';
import { isMain } from './lib';

// Stop at a quote, bracket, backtick or `<`, so `public/static/images/<slug>` and a bare
// `public/static/images/` are examples, not files (FR-66).
const IMAGE_REF = /\/static\/images\/[^\s)"'<>`]+/g;
// Site links in a body: markdown links and href attributes that start with a locale (SDD 4.7.6).
const SITE_LINK = /\]\((\/(?:kr|en)(?:\/[^\s)]*)?)\)|href="(\/(?:kr|en)(?:\/[^"]*)?)"/g;
// Client window pages (SDD 5.5.1). Any one language under playground/ is a built page too.
const CLIENT_PAGES = ['posts', 'glossary', 'about', 'rss', 'search', 'playground', 'notices', 'privacy'];
const PLAYGROUND_LANG = /^\/(kr|en)\/playground\/[^/]+\/$/;

const legacySources = legacyRedirects().map((rule) => match(rule.source, { decode: (x: string) => x }));

// Every address the build makes for posts, folders and client windows.
async function builtAddresses(posts: Post[]): Promise<Set<string>> {
  const built = new Set(posts.map((p) => p.path));
  for (const locale of LOCALES) {
    built.add(`/${locale}/`);
    for (const page of CLIENT_PAGES) built.add(`/${locale}/${page}/`);
    for (const parent of await getTree(locale)) {
      built.add(parent.path);
      for (const child of parent.children) built.add(child.path);
    }
  }
  return built;
}

// A link is fine when the build makes its address (proxy.ts adds a missing trailing slash) or an old
// address rule answers it (NFR-20).
function isKnownLink(link: string, built: Set<string>): boolean {
  let decoded = link;
  try {
    decoded = decodeURI(link);
  } catch {
    // Keep a malformed escape as written; it matches nothing and is reported.
  }
  const slashed = decoded.endsWith('/') ? decoded : `${decoded}/`;
  if (built.has(slashed) || PLAYGROUND_LANG.test(slashed)) return true;
  return legacySources.some((matches) => matches(encodeURI(decoded)));
}

async function gather(run: () => Promise<unknown>, into: ContentError[], file: string) {
  try {
    await run();
  } catch (error) {
    if (error instanceof ContentCheckError) into.push(...error.errors);
    else into.push({ file, message: (error as Error).message });
  }
}

// Every check of SDD 4.7.6 over the whole content folder. Never throws; the first error does not stop the rest.
// Not yet checked: notices (order 3).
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
  // Notices frontmatter and start/end ranges (FR-204, FR-205).
  for (const locale of LOCALES) await gather(() => getNotices(locale), errors, `notices/${locale}`);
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
  // A broken tree is already reported above; links are then not checked.
  const built = postErrors.length ? null : await builtAddresses(LOCALES.flatMap((l) => posts[l])).catch(() => null);
  for (const post of LOCALES.flatMap((l) => posts[l])) {
    // Site links (NFR-20). Needs every post and the tree.
    if (built) {
      for (const m of post.body.matchAll(SITE_LINK)) {
        const link = (m[1] ?? m[2]).replace(/[#?].*$/, '');
        if (!isKnownLink(link, built)) {
          errors.push({ file: post.filePath, message: `site link is not a built address or a legacy redirect: ${link}` });
        }
      }
    }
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
