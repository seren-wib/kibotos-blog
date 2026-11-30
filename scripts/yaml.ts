// A small YAML reader for the edge list and the contract fixtures (SDD 4.9.3, 4.9.11).
// It covers the indentation, lists, quotes and scalars those files use.

type Node = null | boolean | number | string | Node[] | { [key: string]: Node };

type Line = { indent: number; text: string; number: number };

function stripComment(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '#') return line.slice(0, i);
  }
  return line;
}

function linesOf(source: string): Line[] {
  const lines: Line[] = [];
  source.split(/\r?\n/).forEach((raw, index) => {
    const cut = stripComment(raw).replace(/\s+$/, '');
    if (cut.trim() === '') return;
    const indent = cut.match(/^ */)?.[0].length ?? 0;
    lines.push({ indent, text: cut.slice(indent), number: index + 1 });
  });
  return lines;
}

function splitKey(text: string, number: number): { key: string; rest: string } {
  if (text.startsWith('"') || text.startsWith("'")) {
    const quote = text[0];
    const end = text.indexOf(quote, 1);
    if (end < 0 || text[end + 1] !== ':') throw new Error(`yaml:${number}: key is not closed`);
    return { key: text.slice(1, end), rest: text.slice(end + 2).trim() };
  }
  const colon = text.indexOf(':');
  if (colon < 0) throw new Error(`yaml:${number}: expected a key`);
  return { key: text.slice(0, colon).trim(), rest: text.slice(colon + 1).trim() };
}

function parseScalar(text: string): Node {
  if (text === '[]') return [];
  if (text === '{}') return {};
  if (text === '~' || text === 'null' || text === '') return null;
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text.startsWith('"')) return JSON.parse(text) as string;
  if (text.startsWith("'")) return text.slice(1, -1).replaceAll("''", "'");
  if (/^-?\d+$/.test(text)) return Number(text);
  return text;
}

function parseBlock(lines: Line[], start: number, indent: number): { value: Node; next: number } {
  if (start >= lines.length || lines[start].indent < indent) return { value: null, next: start };
  if (lines[start].text.startsWith('- ')) return parseList(lines, start, lines[start].indent);
  return parseMap(lines, start, lines[start].indent);
}

function parseMap(lines: Line[], start: number, indent: number): { value: { [key: string]: Node }; next: number } {
  const map: { [key: string]: Node } = {};
  let index = start;
  while (index < lines.length && lines[index].indent === indent && !lines[index].text.startsWith('- ')) {
    const { key, rest } = splitKey(lines[index].text, lines[index].number);
    if (rest === '|' || rest === '>' || rest.startsWith('|') || rest.startsWith('>')) {
      const block: string[] = [];
      index += 1;
      while (index < lines.length && lines[index].indent > indent) {
        block.push(lines[index].text);
        index += 1;
      }
      map[key] = block.join('\n');
    } else if (rest === '') {
      const nested = parseBlock(lines, index + 1, indent + 1);
      map[key] = nested.value;
      index = nested.next;
    } else {
      map[key] = parseScalar(rest);
      index += 1;
    }
  }
  return { value: map, next: index };
}

function parseList(lines: Line[], start: number, indent: number): { value: Node[]; next: number } {
  const list: Node[] = [];
  let index = start;
  while (index < lines.length && lines[index].indent === indent && lines[index].text.startsWith('- ')) {
    const rest = lines[index].text.slice(2);
    if (!rest.includes(':')) {
      list.push(parseScalar(rest));
      index += 1;
      continue;
    }
    const { key, rest: valueRest } = splitKey(rest, lines[index].number);
    const item: { [key: string]: Node } = {};
    if (valueRest === '') {
      const nested = parseBlock(lines, index + 1, indent + 1);
      item[key] = nested.value;
      index = nested.next;
    } else {
      item[key] = parseScalar(valueRest);
      index += 1;
    }
    if (index < lines.length && lines[index].indent > indent) {
      const more = parseMap(lines, index, lines[index].indent);
      Object.assign(item, more.value);
      index = more.next;
    }
    list.push(item);
  }
  return { value: list, next: index };
}

/** Parses one YAML document. A file that is only comments returns null. */
export function parseYaml(source: string): unknown {
  const docs = parseYamlDocuments(source);
  return docs.length === 0 ? null : docs[0];
}

/** Parses every document in a file. A leading `---` starts no empty document. */
export function parseYamlDocuments(source: string): unknown[] {
  const docs: unknown[] = [];
  for (const part of source.split(/\n(?=---\s*$)/m)) {
    const body = part.replace(/^---\s*$/m, '');
    const lines = linesOf(body);
    if (lines.length === 0) continue;
    const parsed = parseBlock(lines, 0, lines[0].indent);
    docs.push(parsed.value);
  }
  return docs;
}
