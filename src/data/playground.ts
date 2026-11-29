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

/**
 * Programs of the SortVisualizer post embed (FR-67). Each sorts the array that replaces `__INPUT__`
 * and prints the step trace the embed animates, one line per step:
 * `INIT v0 v1 ...` the input, `PHASE build|sort` a new stage, `CMP i j` compared a[i] and a[j],
 * `SWAP i j` swapped them, `SORTED i` a[i] is in its final place, `DONE v0 v1 ...` the result.
 */
export const SORT_LANGS = ['c', 'python', 'javascript'] as const;
export type SortLang = (typeof SORT_LANGS)[number];

export const sortPrograms: Record<'heap-sort', { name: string; code: Record<SortLang, string> }> = {
  'heap-sort': {
    name: 'Heap Sort',
    code: {
      c: `#include <stdio.h>

static int a[] = {__INPUT__};
static int n = sizeof a / sizeof a[0];

static void print_array(const char *tag) {
    printf("%s", tag);
    for (int i = 0; i < n; i++) printf(" %d", a[i]);
    printf("\\n");
}

static void swap(int i, int j) {
    int t = a[i];
    a[i] = a[j];
    a[j] = t;
    printf("SWAP %d %d\\n", i, j);
}

/* Push a[i] down until it is larger than both children (heap is a[0..size-1]). */
static void sift_down(int i, int size) {
    for (;;) {
        int largest = i;
        int left = 2 * i + 1;
        int right = 2 * i + 2;
        if (left < size) {
            printf("CMP %d %d\\n", left, largest);
            if (a[left] > a[largest]) largest = left;
        }
        if (right < size) {
            printf("CMP %d %d\\n", right, largest);
            if (a[right] > a[largest]) largest = right;
        }
        if (largest == i) return;
        swap(i, largest);
        i = largest;
    }
}

int main(void) {
    print_array("INIT");
    printf("PHASE build\\n");
    for (int i = n / 2 - 1; i >= 0; i--) sift_down(i, n);

    printf("PHASE sort\\n");
    for (int end = n - 1; end > 0; end--) {
        swap(0, end);           /* the max goes to the end */
        printf("SORTED %d\\n", end);
        sift_down(0, end);      /* repair the smaller heap */
    }
    printf("SORTED 0\\n");
    print_array("DONE");
    return 0;
}
`,
      python: `def sift_down(a, i, size):
    """Push a[i] down until it is larger than both children (heap is a[0:size])."""
    while True:
        largest = i
        left, right = 2 * i + 1, 2 * i + 2
        if left < size:
            print("CMP", left, largest)
            if a[left] > a[largest]:
                largest = left
        if right < size:
            print("CMP", right, largest)
            if a[right] > a[largest]:
                largest = right
        if largest == i:
            return
        a[i], a[largest] = a[largest], a[i]
        print("SWAP", i, largest)
        i = largest


a = [__INPUT__]
n = len(a)
print("INIT", *a)
print("PHASE build")
for i in range(n // 2 - 1, -1, -1):
    sift_down(a, i, n)

print("PHASE sort")
for end in range(n - 1, 0, -1):
    a[0], a[end] = a[end], a[0]  # the max goes to the end
    print("SWAP", 0, end)
    print("SORTED", end)
    sift_down(a, 0, end)  # repair the smaller heap
print("SORTED", 0)
print("DONE", *a)
`,
      javascript: `const a = [__INPUT__];

// Push a[i] down until it is larger than both children (heap is a[0..size-1]).
function siftDown(i, size) {
  for (;;) {
    let largest = i;
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    if (left < size) {
      console.log('CMP', left, largest);
      if (a[left] > a[largest]) largest = left;
    }
    if (right < size) {
      console.log('CMP', right, largest);
      if (a[right] > a[largest]) largest = right;
    }
    if (largest === i) return;
    [a[i], a[largest]] = [a[largest], a[i]];
    console.log('SWAP', i, largest);
    i = largest;
  }
}

console.log('INIT', ...a);
console.log('PHASE build');
for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) siftDown(i, a.length);

console.log('PHASE sort');
for (let end = a.length - 1; end > 0; end--) {
  [a[0], a[end]] = [a[end], a[0]]; // the max goes to the end
  console.log('SWAP', 0, end);
  console.log('SORTED', end);
  siftDown(0, end); // repair the smaller heap
}
console.log('SORTED', 0);
console.log('DONE', ...a);
`,
    },
  },
};
