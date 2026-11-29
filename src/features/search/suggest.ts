/** Damerau-Levenshtein distance, optimal string alignment form: a swap of two neighbours is one edit (SDD 4.5.4). */
export function _editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  const d: number[][] = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array<number>(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[x.length][y.length];
}

/**
 * The word nearest to `query` by edit distance, when the distance is at most 2 and at most a third
 * of the query length. On equal distance the word that comes first in `words` wins (SDD 4.5.4, FR-91).
 */
export function suggest(query: string, words: string[]): string | null {
  const q = query.trim().toLowerCase();
  const limit = Math.min(2, [...q].length / 3);
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const word of words) {
    const w = word.toLowerCase();
    if (w === q || Math.abs([...w].length - [...q].length) > limit) continue;
    const distance = _editDistance(q, w);
    if (distance <= limit && distance < bestDistance) {
      best = w;
      bestDistance = distance;
    }
  }
  return best;
}
