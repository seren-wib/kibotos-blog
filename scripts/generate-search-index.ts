import { compilePost } from '../src/content/mdx';
import { getPosts } from '../src/content/posts';
import { LOCALES, type Post } from '../src/content/types';
import { writeOut } from './lib';

// The search index file of one locale (SDD 4.5.1). The features module reads it with the same shape.
export type SearchIndex = {
  posts: { path: string; title: string; summary: string; text: string }[];
  vocab: string[];
};

const WORD = /[\p{L}\p{N}]+/gu;

export async function buildSearchIndex(posts: Post[]): Promise<SearchIndex> {
  const entries: SearchIndex['posts'] = [];
  const vocab = new Set<string>();
  for (const post of posts) {
    const { text } = await compilePost(post);
    entries.push({ path: post.path, title: post.title, summary: post.summary, text });
    // Lower case, two letters or more, no repeats, in order of first use (spelling suggestions, FR-91).
    for (const word of `${post.title} ${text}`.toLowerCase().match(WORD) ?? []) {
      if ([...word].length >= 2) vocab.add(word);
    }
  }
  return { posts: entries, vocab: [...vocab] };
}

export async function generateSearchIndex(out: string): Promise<string[]> {
  const written: string[] = [];
  for (const locale of LOCALES) {
    const index = await buildSearchIndex(await getPosts(locale));
    written.push(await writeOut(out, `data/${locale}/search.json`, JSON.stringify(index)));
  }
  return written;
}
