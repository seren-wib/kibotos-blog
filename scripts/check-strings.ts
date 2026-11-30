// `npm run check:strings` (NFR-32, STP 3.8): no Hangul literal in the sources under src/ outside the
// dictionaries. It reads syntax trees, so comments never count.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { isMain } from './lib';

const HANGUL = /\p{Script=Hangul}/u;
const DICTIONARIES = 'src/i18n/';

// Files left out one by one, each with its reason. Never a whole folder.
const NOT_SCREEN = new Set([
  // The old blog's address table: its Korean keys are old URLs, and no screen draws them.
  'src/redirects/legacy.ts',
  // The profile window's content per language (SDD 4.6.3): its kr half is Korean content, like a post.
  'src/data/profile.ts',
  // Privacy policy and collected-data table per language (SDD 4.10.11): kr half is Korean document content.
  'src/data/privacy/collected.ts',
  'src/data/privacy/policy.ts',
]);

export const isScreenSource = (file: string) =>
  /\.tsx?$/.test(file) && !file.startsWith(DICTIONARIES) && !NOT_SCREEN.has(file);

export const sourceFiles = (): string[] =>
  execFileSync('git', ['ls-files', '-z', '--', 'src'], { encoding: 'utf8' }).split('\0').filter(isScreenSource);

// String literals (JSX attribute values among them), the pieces of template literals and JSX text.
const isText = (node: ts.Node): node is ts.LiteralLikeNode =>
  ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node);

export function hangulLiterals(fileName: string, source: string): { line: number; text: string }[] {
  const tree = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const hits: { line: number; text: string }[] = [];
  const visit = (node: ts.Node) => {
    if (isText(node) && HANGUL.test(node.text)) {
      // JSX text starts right after the tag, so count the line from its first printed character.
      const start = ts.isJsxText(node) ? node.pos + node.text.length - node.text.trimStart().length : node.getStart();
      hits.push({ line: tree.getLineAndCharacterOfPosition(start).line + 1, text: node.text.trim() });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return hits;
}

if (isMain(import.meta)) {
  const files = sourceFiles();
  let found = 0;
  for (const file of files) {
    for (const { line, text } of hangulLiterals(file, readFileSync(file, 'utf8'))) {
      console.error(`${file}:${line}: ${text}`);
      found++;
    }
  }
  console.log(`check:strings: ${files.length} files, ${found} Hangul literals outside the dictionaries`);
  if (found) process.exitCode = 1;
}
