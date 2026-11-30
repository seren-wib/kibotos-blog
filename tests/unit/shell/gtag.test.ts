import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const srcFiles = (dir: string): string[] => {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...srcFiles(path));
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
};

const sourceFile = (file: string) =>
  ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

const functionName = (node: ts.Node): string | undefined => {
  let cur: ts.Node | undefined = node.parent;
  while (cur) {
    if ((ts.isFunctionDeclaration(cur) || ts.isFunctionExpression(cur)) && cur.name) return cur.name.text;
    cur = cur.parent;
  }
  return undefined;
};

const calleeText = (expr: ts.Expression, sf: ts.SourceFile) => expr.getText(sf);

const isGtagCall = (node: ts.CallExpression, sf: ts.SourceFile) => {
  const text = calleeText(node.expression, sf);
  return text === 'gtag' || text === 'window.gtag';
};

const isDataLayerPush = (node: ts.CallExpression, sf: ts.SourceFile) => {
  const expr = node.expression;
  if (!ts.isPropertyAccessExpression(expr) && !ts.isPropertyAccessChain(expr)) return false;
  if (expr.name.text !== 'push') return false;
  return calleeText(expr.expression, sf).replace(/\?$/, '').endsWith('dataLayer');
};

const literal = (node: ts.Expression | undefined) =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;

describe('gtag calls', () => {
  it('FR-266 the source calls gtag only for js, config and the post scroll event', () => {
    const gtag: { file: string; args: string }[] = [];
    const pushes: string[] = [];
    const forbidden: string[] = [];

    for (const file of srcFiles('src')) {
      const sf = sourceFile(file);
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node) && isGtagCall(node, sf)) {
          const first = literal(node.arguments[0]);
          const second = literal(node.arguments[1]);
          gtag.push({ file, args: [first, second].filter(Boolean).join(' ') });
          const argText = node.arguments.map((arg) => arg.getText(sf)).join(' ');
          if (/\buser_id\b/.test(argText) || /\buser_properties\b/.test(argText)) forbidden.push(`${file} ${argText}`);
        }
        if (ts.isCallExpression(node) && isDataLayerPush(node, sf) && functionName(node) !== 'gtag') {
          pushes.push(`${file}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }

    expect(gtag.map((call) => call.args).sort()).toEqual(['config', 'event scroll', 'js']);
    expect(pushes).toEqual([]);
    expect(forbidden).toEqual([]);
  });
});
