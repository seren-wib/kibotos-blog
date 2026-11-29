import type { PlaygroundLang } from '../features/playground/types';

// Playground example code (SDD 4.6.4). Choosing a language or pressing reset puts this in the editor
// (FR-97, FR-99). The SQL example is also the starting code of the SqlPlayground post embed (FR-67).

/** Names on the language buttons. They are language names, the same in both locales. */
export const LANG_NAMES: Record<PlaygroundLang, string> = {
  sql: 'SQL',
  html: 'HTML',
  javascript: 'JavaScript',
  python: 'Python',
  c: 'C',
  cpp: 'C++',
};

export const examples: Record<PlaygroundLang, string> = {
  sql: `CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT, level INTEGER);
INSERT INTO posts (title, level) VALUES
  ('Array', 1), ('Linked list', 1), ('Heap', 2), ('Graph', 3);

SELECT level, COUNT(*) AS posts
FROM posts
GROUP BY level
ORDER BY level;
`,
  html: `<!doctype html>
<html>
  <head>
    <style>
      body { font-family: system-ui, sans-serif; padding: 16px; }
      .count { font-size: 40px; font-weight: 700; margin: 8px 0; }
    </style>
  </head>
  <body>
    <h1>Counter</h1>
    <div class="count" id="count">0</div>
    <button id="add">+1</button>
    <script>
      let n = 0;
      document.getElementById('add').addEventListener('click', () => {
        n += 1;
        document.getElementById('count').textContent = n;
      });
    </script>
  </body>
</html>
`,
  javascript: `const scores = { kim: 82, lee: 95, park: 77 };

const ranked = Object.entries(scores).sort(([, a], [, b]) => b - a);
for (const [name, score] of ranked) {
  console.log(\`\${name}: \${score}\`);
}
console.log('best', ranked[0]);
`,
  python: `nums = [3, 9, 1, 7, 4]

print(f"count = {len(nums)}")
print(f"sum   = {sum(nums)}")
print(f"max   = {max(nums)}")
print(sorted(nums, reverse=True))
`,
  c: `#include <stdio.h>

int main(void) {
    int nums[] = {3, 9, 1, 7, 4};
    int n = sizeof nums / sizeof nums[0];

    long sum = 0;
    for (int i = 0; i < n; i++) sum += nums[i];

    printf("sum = %ld\\n", sum);
    printf("avg = %.2f\\n", (double)sum / n);
    return 0;
}
`,
  cpp: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::vector<int> v{3, 9, 1, 7, 4};
    std::ranges::sort(v);
    for (int x : v) std::cout << x << ' ';
    std::cout << '\\n' << "sum = " << std::accumulate(v.begin(), v.end(), 0) << '\\n';
}
`,
};
