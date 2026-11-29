// The old blog's address rules (seren-wib/vercel-blog `data/redirects.js`), moved without changing their
// form so `next.config.ts` can hand them to `redirects()` (SDD 4.8.6, 12.1). Changes against the old file:
// the 20 rules that sent visitors to a page-number address now send them to the address without it, the
// page-number addresses themselves get rules (FR-165), and /<locale>/projects/ goes to the archive (FR-131).

export type Redirect = { source: string; destination: string; permanent: true };

const ARCHIVE = 'https://archive.kibotos.dev';

// Categories that lived at /blog/<category>/ before the parent level: old name -> '<parent>/<category>'.
// An explicit list: child names can repeat across parents, and only these old addresses existed.
const movedCategories: Record<string, string> = {
  unity: 'dev/unity',
  git: 'dev/git',
  sql: 'dev/sql',
  web: 'dev/web',
  auth: 'dev/auth',
  payments: 'dev/payments',
  devops: 'dev/devops',
  cloudflare: 'dev/cloudflare',
  hardware: 'dev/hardware',
  'computer-systems': 'cs-fundamentals/computer-systems',
  'data-structures': 'cs-fundamentals/data-structures',
  'software-engineering': 'cs-fundamentals/software-engineering',
  'database-systems': 'cs-fundamentals/database-systems',
  'information-retrieval': 'cs-fundamentals/information-retrieval',
  network: 'cs-fundamentals/network',
  os: 'cs-fundamentals/os',
  ai: 'cs-fundamentals/ai',
  'cloud-computing': 'cs-fundamentals/cloud-computing',
  stairno: 'side-projects/stairno',
  devblog: 'side-projects/devblog',
  'project-docs': 'side-projects/project-docs',
  'coffee-shop': 'side-projects/coffee-shop',
  woowangthon: 'hackathon/woowangthon',
};

// Old top-level categories whose name is now a parent: old file -> current '<parent>/<category>/<file>'.
const categoriesTurnedParents: Record<string, Record<string, string>> = {
  hackathon: {
    'hackathon-grokbot-bus-transfer': 'hackathon/grokbot/hackathon-grokbot-bus-transfer',
  },
  'side-projects': {
    'side-projects-random-idea-generator': 'side-projects/skills/skills-random-idea-generator',
  },
};

// Categories renamed under a parent: old '<parent>/<category>' -> current, with the posts that moved.
const renamedChildCategories: Record<string, { to: string; posts: Record<string, string> }> = {
  'side-projects/random-idea': {
    to: 'side-projects/skills',
    posts: { 'random-idea-generator': 'skills-random-idea-generator' },
  },
};

// Current path of a post given as '<old category>/<file>'.
function currentPostPath(oldPath: string): string {
  const [category, ...rest] = oldPath.split('/');
  if (movedCategories[category]) return [movedCategories[category], ...rest].join('/');
  return categoriesTurnedParents[category]?.[rest.join('/')] ?? oldPath;
}

// Old category names grouped by their parent, for one pattern rule per parent.
const movedByParent = Object.entries(movedCategories).reduce<Record<string, string[]>>((groups, [name, current]) => {
  const parent = current.split('/')[0];
  (groups[parent] ??= []).push(name);
  return groups;
}, {});

// Old flat post addresses (/blog/<slug>), mapped to the post's path under /blog/<category>/ at the time.
const movedPosts: Record<string, string> = {
  '01unity': 'unity/unity-01-basics',
  // unity-err was merged into unity-01-basics (mergedPosts); the old rule took two steps.
  'unity-err': 'unity/unity-01-basics',
  '05-03딥러닝': 'ai/ai-05-03-deep-learning',
  '05-04CNN': 'ai/ai-05-04-cnn',
  '06-01LLM': 'ai/ai-06-01-llm',
  '07-01AI-agent': 'ai/ai-07-01-ai-agent',
  '06sync': 'os/os-06-sync-1',
  '07sync': 'os/os-07-sync-2',
  '08sched': 'os/os-08-scheduling',
  '09mem': 'os/os-09-memory',
  '10virtual-mem1': 'os/os-10-virtual-memory-1',
  '11virtual-mem2': 'os/os-11-virtual-memory-2',
  '12virtual-mem3': 'os/os-12-virtual-memory-3',
  '13IO': 'os/os-13-io',
  '14storage': 'os/os-14-storage',
  '15filesystem': 'os/os-15-file-system',
  'network-overview': 'network/network-ch1-2-overview',
  'ch3-data-transmission': 'network/network-ch3-data-transmission',
  'ch4-transmission-media': 'network/network-ch4-transmission-media',
  'ch4-appendix-antenna-propagation': 'network/network-ch4a-appendix-antenna-propagation',
  'ch5-encoding': 'network/network-ch5-encoding',
  'ch6 error correction': 'network/network-ch6-error-correction',
  'ch7-data-link': 'network/network-ch7-data-link',
  'ch8-multiplexing': 'network/network-ch8-multiplexing',
  'ch9-wan-1': 'network/network-ch9-wan-1',
};

// Post addresses under /blog/<category>/ from before slugs got the category prefix and English-only names.
const renamedPosts: Record<string, string> = {
  'ai/05-03딥러닝': 'ai/ai-05-03-deep-learning',
  'ai/05-04CNN': 'ai/ai-05-04-cnn',
  'ai/06-01LLM': 'ai/ai-06-01-llm',
  'ai/07-01AI-agent': 'ai/ai-07-01-ai-agent',
  'ai/07-02Agent': 'ai/ai-07-02-rag',
  'cloud-computing/hw1-cloud-basics': 'cloud-computing/cloud-computing-hw1-cloud-basics',
  'cloud-computing/hw2-kvm-vm-cluster': 'cloud-computing/cloud-computing-hw2-kvm-vm-cluster',
  'cloud-computing/hw3-htcondor-cluster': 'cloud-computing/cloud-computing-hw3-htcondor-cluster',
  'computer-systems/ch1-big-picture': 'computer-systems/computer-systems-ch1-big-picture',
  'computer-systems/ch2-data-representation': 'computer-systems/computer-systems-ch2-data-representation',
  'network/ch1-2-network-overview': 'network/network-ch1-2-overview',
  'network/ch3-data-transmission': 'network/network-ch3-data-transmission',
  'network/ch4-transmission-media': 'network/network-ch4-transmission-media',
  'network/ch4a-appendix-antenna-propagation': 'network/network-ch4a-appendix-antenna-propagation',
  'network/ch5-encoding': 'network/network-ch5-encoding',
  'network/ch6-error-correction': 'network/network-ch6-error-correction',
  'network/ch7-data-link': 'network/network-ch7-data-link',
  'network/ch8-multiplexing': 'network/network-ch8-multiplexing',
  'network/ch9-wan-1': 'network/network-ch9-wan-1',
  'os/06sync': 'os/os-06-sync-1',
  'os/07sync': 'os/os-07-sync-2',
  'os/08sched': 'os/os-08-scheduling',
  'os/09mem': 'os/os-09-memory',
  'os/10virtual-mem1': 'os/os-10-virtual-memory-1',
  'os/11virtual-mem2': 'os/os-11-virtual-memory-2',
  'os/12virtual-mem3': 'os/os-12-virtual-memory-3',
  'os/13IO': 'os/os-13-io',
  'os/14storage': 'os/os-14-storage',
  'os/15filesystem': 'os/os-15-file-system',
  'software-engineering/ch1-overview': 'software-engineering/software-engineering-ch1-overview',
  'software-engineering/ch2-process-models': 'software-engineering/software-engineering-ch2-process-models',
  'sql/mysql-cheatsheet': 'sql/sql-mysql-cheatsheet',
  'unity/01unity': 'unity/unity-01-basics',
};

const encodePath = (postPath: string) => postPath.split('/').map(encodeURIComponent).join('/');

// Old post addresses go straight to the Korean post (posts were Korean-only before /kr and /en existed).
const postRedirects = Object.entries({ ...movedPosts, ...renamedPosts }).map(([from, to]) => ({
  source: `/blog/${encodePath(from)}`,
  destination: `/kr/blog/${encodePath(currentPostPath(to))}/`,
}));

// Rules for addresses that may come with or without a locale prefix. Without one they go to /kr in one
// step, instead of proxy.ts adding /kr first and a rule moving them second.
const prefixes = [
  { from: '/:locale(kr|en)', to: '/:locale' },
  { from: '', to: '/kr' },
];

const each = <T>(table: Record<string, T>, rule: (from: string, to: T) => Omit<Redirect, 'permanent'>[]) =>
  prefixes.flatMap((prefix) => Object.entries(table).flatMap(([from, to]) => rule(from, to).map((r) => ({ ...r, prefix }))));

const withPrefix = (rules: { source: string; destination: string; prefix: (typeof prefixes)[number] }[]) =>
  rules.map(({ source, destination, prefix }) => ({ source: `${prefix.from}${source}`, destination: `${prefix.to}${destination}` }));

// Posts taken down and replaced by a rewritten one (same locale, same category).
const replacedPosts: Record<string, string> = {
  'database-systems/database-systems-ch2-db-systems-er-model': 'database-systems/database-systems-ch2-er-schema-table',
  'database-systems/database-systems-ch3-relational-data-model': 'database-systems/database-systems-ch2-er-schema-table',
};

// Term-only posts whose entries moved into the glossary. The category stays.
const glossaryPosts = [
  'dev/auth/auth-00-basics',
  'dev/cloudflare/cloudflare-00-basics',
  'dev/devops/devops-00-basics',
  'dev/payments/payments-00-basics',
  'dev/web/web-00-basics',
];

// Posts merged into another post: '<parent>/<category>/<file>' -> merged post.
const mergedPosts: Record<string, string> = {
  'side-projects/coffee-shop/coffee-shop-01-requirements-design': 'side-projects/coffee-shop/coffee-shop-00-overview',
  'side-projects/coffee-shop/coffee-shop-02-docs-sync': 'side-projects/project-docs/project-docs-01-docs-sync',
  'side-projects/coffee-shop/coffee-shop-03-backend-foundation': 'side-projects/coffee-shop/coffee-shop-00-overview',
  'side-projects/coffee-shop/coffee-shop-04-backend-features': 'side-projects/coffee-shop/coffee-shop-00-overview',
  'side-projects/coffee-shop/coffee-shop-05-frontend': 'side-projects/coffee-shop/coffee-shop-00-overview',
  'side-projects/coffee-shop/coffee-shop-06-deploy': 'side-projects/coffee-shop/coffee-shop-00-overview',
  'side-projects/project-docs/project-docs-01-growing-docs': 'side-projects/project-docs/project-docs-00-overview',
  'side-projects/project-docs/project-docs-02-decision-records': 'side-projects/project-docs/project-docs-00-overview',
  'side-projects/project-docs/project-docs-03-standards': 'side-projects/project-docs/project-docs-00-overview',
  'side-projects/stairno/stairno-01-shared-ui': 'side-projects/stairno/stairno-00-roadmap',
  'side-projects/stairno/stairno-04a-payment-rehearsal': 'side-projects/stairno/stairno-03-payments',
  'side-projects/devblog/devblog-02-sort-visualizer': 'side-projects/devblog/devblog-01-playground',
  'side-projects/devblog/devblog-03-giscus-comments': 'side-projects/devblog/devblog-01-playground',
  'dev/unity/unity-err': 'dev/unity/unity-01-basics',
};

// Series posts renumbered after merges so file numbers have no gaps.
const renumberedPosts: Record<string, string> = {
  'side-projects/devblog/devblog-04-agent-environment': 'side-projects/devblog/devblog-02-agent-environment',
  'side-projects/project-docs/project-docs-04-docs-sync': 'side-projects/project-docs/project-docs-01-docs-sync',
  'side-projects/stairno/stairno-02-account-plan': 'side-projects/stairno/stairno-01-account-plan',
  'side-projects/stairno/stairno-03-login': 'side-projects/stairno/stairno-02-login',
  'side-projects/stairno/stairno-04-payments': 'side-projects/stairno/stairno-03-payments',
};

const replacedPostRedirects = withPrefix(
  each(replacedPosts, (from, to) => [{ source: `/blog/${from}`, destination: `/blog/${currentPostPath(to)}/` }]),
);
const glossaryPostRedirects = withPrefix(
  each(Object.fromEntries(glossaryPosts.map((p) => [p, p])), (from) => [{ source: `/blog/${from}`, destination: '/glossary/' }]),
);
const mergedPostRedirects = withPrefix(each(mergedPosts, (from, to) => [{ source: `/blog/${from}`, destination: `/blog/${to}/` }]));
const renumberedPostRedirects = withPrefix(
  each(renumberedPosts, (from, to) => [{ source: `/blog/${from}`, destination: `/blog/${to}/` }]),
);

// Tag pages were replaced by category pages. Every tag slug matches a category folder name.
// The page-number forms drop the page (FR-165).
const tagRedirects = [
  { source: '/tags', destination: '/kr/' },
  ...Object.entries(movedByParent).flatMap(([parent, children]) => {
    const tag = `:tag(${children.join('|')})`;
    return [
      { source: `/tags/${tag}`, destination: `/kr/blog/${parent}/:tag/` },
      { source: `/tags/${tag}/page/:page`, destination: `/kr/blog/${parent}/:tag/` },
    ];
  }),
  ...Object.keys(categoriesTurnedParents).map((parent) => ({ source: `/tags/${parent}`, destination: `/kr/blog/${parent}/` })),
  { source: '/tags/:tag', destination: '/kr/blog/category/:tag/' },
  { source: '/tags/:tag/page/:page', destination: '/kr/blog/category/:tag/' },
];

// The full post list lives on each locale's home. Every page of the old list goes there (FR-165).
const listRedirects = [
  { source: '/blog', destination: '/kr/' },
  { source: '/blog/page/1', destination: '/kr/' },
  { source: '/blog/page/:page', destination: '/kr/' },
  { source: '/page/1', destination: '/kr/' },
  { source: '/:locale(kr|en)/page/1', destination: '/:locale/' },
];

// The Latest page and the category index were removed.
const removedPageRedirects = [
  { source: '/latest', destination: '/kr/' },
  { source: '/:locale(kr|en)/latest', destination: '/:locale/' },
  { source: '/blog/category', destination: '/kr/' },
  { source: '/:locale(kr|en)/blog/category', destination: '/:locale/' },
  ...prefixes.map((prefix) => ({
    source: `${prefix.from}/blog/information-retrieval/information-retrieval-ch7a-midterm-review`,
    destination: `${prefix.to}/blog/${movedCategories['information-retrieval']}/`,
  })),
];

// Posts and category pages from before the parent categories, one rule per parent.
const movedCategoryRedirects = prefixes.flatMap(({ from, to }) => [
  ...Object.entries(movedByParent).flatMap(([parent, children]) => {
    const category = `:category(${children.join('|')})`;
    return [
      { source: `${from}/blog/category/${category}`, destination: `${to}/blog/${parent}/:category/` },
      { source: `${from}/blog/category/${category}/page/:page`, destination: `${to}/blog/${parent}/:category/` },
      { source: `${from}/blog/${category}/:slug`, destination: `${to}/blog/${parent}/:category/:slug/` },
    ];
  }),
  ...Object.entries(categoriesTurnedParents).flatMap(([parent, posts]) => [
    { source: `${from}/blog/category/${parent}`, destination: `${to}/blog/${parent}/` },
    { source: `${from}/blog/category/${parent}/page/:page`, destination: `${to}/blog/${parent}/` },
    ...Object.entries(posts).map(([file, current]) => ({ source: `${from}/blog/${parent}/${file}`, destination: `${to}/blog/${current}/` })),
  ]),
  ...Object.entries(renamedChildCategories).flatMap(([old, { to: current, posts }]) => [
    { source: `${from}/blog/${old}`, destination: `${to}/blog/${current}/` },
    { source: `${from}/blog/${old}/page/:page`, destination: `${to}/blog/${current}/` },
    ...Object.entries(posts).map(([file, newFile]) => ({
      source: `${from}/blog/${old}/${file}`,
      destination: `${to}/blog/${current}/${newFile}/`,
    })),
  ]),
]);

// Rules this blog adds. Last, so every old rule above wins first.
const addedRedirects = [
  // The projects screen stays on the old blog (FR-131).
  { source: '/:locale(kr|en)/projects', destination: `${ARCHIVE}/:locale/projects/` },
  // Page-number addresses of the home, a parent and a category (FR-165).
  ...prefixes.flatMap(({ from, to }) => [
    { source: `${from}/page/:page(\\d+)`, destination: `${to}/` },
    { source: `${from}/blog/:parent/page/:page(\\d+)`, destination: `${to}/blog/:parent/` },
    { source: `${from}/blog/:parent/:category/page/:page(\\d+)`, destination: `${to}/blog/:parent/:category/` },
  ]),
];

// Specific addresses first: the first matching rule wins, and movedCategoryRedirects would catch them too.
export function legacyRedirects(): Redirect[] {
  return [
    ...postRedirects,
    ...replacedPostRedirects,
    ...glossaryPostRedirects,
    ...mergedPostRedirects,
    ...renumberedPostRedirects,
    ...removedPageRedirects,
    ...tagRedirects,
    ...listRedirects,
    ...movedCategoryRedirects,
    ...addedRedirects,
  ].map((rule) => ({ ...rule, permanent: true }));
}
