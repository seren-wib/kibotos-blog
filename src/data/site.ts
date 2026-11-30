/**
 * Site constants that are the same in every environment (SDD 10).
 * Public values only: they show up in the page HTML anyway.
 */

export const SITE = {
  name: 'kibotos.dev',
  repoUrl: 'https://github.com/seren-wib/kibotos-blog',
  contactEmail: 'smeteor0213@gmail.com',
  adsSettingsUrl: 'https://www.google.com/settings/ads',
} as const;

/** giscus comments: the old repo's Discussions, so existing comments stay attached (FR-72). */
export const GISCUS = {
  repo: 'seren-wib/vercel-blog',
  repoId: 'R_kgDOSTRxbg',
  category: 'General',
  categoryId: 'DIC_kwDOSTRxbs4DJktj',
} as const;
