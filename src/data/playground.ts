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
 * `SWAP i j` swapped them, `SET i v` wrote v into a[i], `SORTED i` a[i] is in its final place,
 * `DONE v0 v1 ...` the result. A search replaces `__TARGET__` too and prints `TARGET x`,
 * `RANGE low high` (the candidates left), `CMP i i` (a[i] against x) and `RESULT index` (-1: not found).
 */
export const SORT_LANGS = ['c', 'python', 'javascript'] as const;
export type SortLang = (typeof SORT_LANGS)[number];

type VisualizerProgram = {
  name: string;
  kind: 'sort' | 'search';
  /** The input must be in ascending order. */
  ascending: boolean;
  start: { input: number[]; target?: number };
  code: Record<SortLang, string>;
};

export const sortPrograms: Record<'heap-sort' | 'insertion-sort' | 'sequential-search' | 'sorted-sequential-search' | 'binary-search', VisualizerProgram> = {
  'heap-sort': {
    name: 'Heap Sort',
    kind: 'sort',
    ascending: false,
    start: { input: [5, 2, 8, 1, 9, 3, 7, 4, 6] },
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
  'insertion-sort': {
    name: 'Insertion Sort',
    kind: 'sort',
    ascending: false,
    start: { input: [5, 2, 8, 1, 9, 3, 7, 4, 6] },
    code: {
      c: `#include <stdio.h>

static int a[] = {__INPUT__};
static int n = sizeof a / sizeof a[0];

static void print_array(const char *tag) {
    printf("%s", tag);
    for (int i = 0; i < n; i++) printf(" %d", a[i]);
    printf("\\n");
}

int main(void) {
    print_array("INIT");
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        printf("PHASE key = %d\\n", key);
        while (j >= 0) {
            printf("CMP %d %d\\n", j, j + 1);
            if (a[j] <= key) break;
            a[j + 1] = a[j];        /* shift right */
            printf("SET %d %d\\n", j + 1, a[j]);
            j--;
        }
        a[j + 1] = key;             /* insert */
        printf("SET %d %d\\n", j + 1, key);
    }
    for (int i = 0; i < n; i++) printf("SORTED %d\\n", i);
    print_array("DONE");
    return 0;
}
`,
      python: `a = [__INPUT__]
print("INIT", *a)
for i in range(1, len(a)):
    key = a[i]
    j = i - 1
    print("PHASE key =", key)
    while j >= 0:
        print("CMP", j, j + 1)
        if a[j] <= key:
            break
        a[j + 1] = a[j]  # shift right
        print("SET", j + 1, a[j])
        j -= 1
    a[j + 1] = key  # insert
    print("SET", j + 1, key)
for i in range(len(a)):
    print("SORTED", i)
print("DONE", *a)
`,
      javascript: `const a = [__INPUT__];
console.log('INIT', ...a);
for (let i = 1; i < a.length; i++) {
  const key = a[i];
  let j = i - 1;
  console.log('PHASE key =', key);
  while (j >= 0) {
    console.log('CMP', j, j + 1);
    if (a[j] <= key) break;
    a[j + 1] = a[j]; // shift right
    console.log('SET', j + 1, a[j]);
    j--;
  }
  a[j + 1] = key; // insert
  console.log('SET', j + 1, key);
}
for (let i = 0; i < a.length; i++) console.log('SORTED', i);
console.log('DONE', ...a);
`,
    },
  },
  'sequential-search': {
    name: 'Sequential Search',
    kind: 'search',
    ascending: false,
    start: { input: [5, 2, 8, 1, 9, 3, 7, 4, 6], target: 7 },
    code: {
      c: `#include <stdio.h>

static int a[] = {__INPUT__};
static int n = sizeof a / sizeof a[0];

static void print_array(const char *tag) {
    printf("%s", tag);
    for (int i = 0; i < n; i++) printf(" %d", a[i]);
    printf("\\n");
}

static int search(int x) {
    for (int i = 0; i < n; i++) {
        printf("RANGE %d %d\\n", i, n - 1);
        printf("CMP %d %d\\n", i, i);
        if (a[i] == x) return i;
    }
    return -1;
}

int main(void) {
    int x = __TARGET__;
    print_array("INIT");
    printf("TARGET %d\\n", x);
    printf("RESULT %d\\n", search(x));
    return 0;
}
`,
      python: `def search(a, x):
    for i in range(len(a)):
        print("RANGE", i, len(a) - 1)
        print("CMP", i, i)
        if a[i] == x:
            return i
    return -1


a = [__INPUT__]
x = __TARGET__
print("INIT", *a)
print("TARGET", x)
print("RESULT", search(a, x))
`,
      javascript: `const a = [__INPUT__];
const x = __TARGET__;

function search() {
  for (let i = 0; i < a.length; i++) {
    console.log('RANGE', i, a.length - 1);
    console.log('CMP', i, i);
    if (a[i] === x) return i;
  }
  return -1;
}

console.log('INIT', ...a);
console.log('TARGET', x);
console.log('RESULT', search());
`,
    },
  },
  'sorted-sequential-search': {
    name: 'Sequential Search (sorted)',
    kind: 'search',
    ascending: true,
    start: { input: [1, 3, 6, 8, 9], target: 2 },
    code: {
      c: `#include <stdio.h>

static int a[] = {__INPUT__};
static int n = sizeof a / sizeof a[0];

static void print_array(const char *tag) {
    printf("%s", tag);
    for (int i = 0; i < n; i++) printf(" %d", a[i]);
    printf("\\n");
}

static int search(int x) {
    for (int i = 0; i < n; i++) {
        printf("RANGE %d %d\\n", i, n - 1);
        printf("CMP %d %d\\n", i, i);
        if (a[i] == x) return i;
        if (a[i] > x) return -1;   /* the rest are larger */
    }
    return -1;
}

int main(void) {
    int x = __TARGET__;
    print_array("INIT");
    printf("TARGET %d\\n", x);
    printf("RESULT %d\\n", search(x));
    return 0;
}
`,
      python: `def search(a, x):
    for i in range(len(a)):
        print("RANGE", i, len(a) - 1)
        print("CMP", i, i)
        if a[i] == x:
            return i
        if a[i] > x:  # the rest are larger
            return -1
    return -1


a = [__INPUT__]
x = __TARGET__
print("INIT", *a)
print("TARGET", x)
print("RESULT", search(a, x))
`,
      javascript: `const a = [__INPUT__];
const x = __TARGET__;

function search() {
  for (let i = 0; i < a.length; i++) {
    console.log('RANGE', i, a.length - 1);
    console.log('CMP', i, i);
    if (a[i] === x) return i;
    if (a[i] > x) return -1; // the rest are larger
  }
  return -1;
}

console.log('INIT', ...a);
console.log('TARGET', x);
console.log('RESULT', search());
`,
    },
  },
  'binary-search': {
    name: 'Binary Search',
    kind: 'search',
    ascending: true,
    start: { input: [1, 3, 6, 8, 9], target: 2 },
    code: {
      c: `#include <stdio.h>

static int a[] = {__INPUT__};
static int n = sizeof a / sizeof a[0];

static void print_array(const char *tag) {
    printf("%s", tag);
    for (int i = 0; i < n; i++) printf(" %d", a[i]);
    printf("\\n");
}

static int search(int low, int high, int x) {
    if (low > high) return -1;
    int mid = (low + high) / 2;
    printf("RANGE %d %d\\n", low, high);
    printf("CMP %d %d\\n", mid, mid);
    if (a[mid] == x) return mid;
    if (x < a[mid]) return search(low, mid - 1, x);
    return search(mid + 1, high, x);
}

int main(void) {
    int x = __TARGET__;
    print_array("INIT");
    printf("TARGET %d\\n", x);
    printf("RESULT %d\\n", search(0, n - 1, x));
    return 0;
}
`,
      python: `def search(a, low, high, x):
    if low > high:
        return -1
    mid = (low + high) // 2
    print("RANGE", low, high)
    print("CMP", mid, mid)
    if a[mid] == x:
        return mid
    if x < a[mid]:
        return search(a, low, mid - 1, x)
    return search(a, mid + 1, high, x)


a = [__INPUT__]
x = __TARGET__
print("INIT", *a)
print("TARGET", x)
print("RESULT", search(a, 0, len(a) - 1, x))
`,
      javascript: `const a = [__INPUT__];
const x = __TARGET__;

function search(low, high) {
  if (low > high) return -1;
  const mid = Math.floor((low + high) / 2);
  console.log('RANGE', low, high);
  console.log('CMP', mid, mid);
  if (a[mid] === x) return mid;
  if (x < a[mid]) return search(low, mid - 1);
  return search(mid + 1, high);
}

console.log('INIT', ...a);
console.log('TARGET', x);
console.log('RESULT', search(0, a.length - 1));
`,
    },
  },
};
