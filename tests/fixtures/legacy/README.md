# Legacy fixtures

Files copied or derived from the old blog (`seren-wib/vercel-blog`), used to check that this blog keeps its addresses (SDD 2.1, STP 2.5 and 3.4).

- `redirect-samples.json`: one sample address for each of the 176 rules in the old blog's `data/redirects.js`, and the `Location` the old blog answered with. Made from old blog commit `6867692` by filling every rule's `source` (a fixed value list gives its first value, `:page` gives `2`, any other parameter gives `sample`) and resolving it against the old rules in order with `path-to-regexp` 6, as Next.js does. Every sample hits its own rule first. Twenty old destinations end in `/page/<n>/`; this blog drops the page number (FR-165), so the tests expect the address without it.
