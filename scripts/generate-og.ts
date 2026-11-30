import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { getTree } from '../src/content/tree';
import type { CategoryNode, Locale, Post } from '../src/content/types';
import {
  OG_FONT_FILES,
  OG_HEIGHT,
  OG_WIDTH,
  categoryLabelOf,
  ogFileName,
  ogRenderKey,
  wrapTitle,
} from '../src/seo/og';
import { SITE } from './lib';

// NFR-34: each share card PNG must be 300 KB or less.
const MAX_OG_BYTES = 300 * 1024;
const TITLE_FONT_SIZE = 48;
const TITLE_MAX_WIDTH = 940;
const TITLE_MAX_LINES = 3;

const FULLWIDTH = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
const NARROW = /[\s!.,;:'"|iIl1]/;
const WIDE = /[WM@#%…]/;

function estimateWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const ch of text) {
    if (FULLWIDTH.test(ch)) width += fontSize * 1.0;
    else if (NARROW.test(ch)) width += fontSize * 0.42;
    else if (WIDE.test(ch)) width += fontSize * 0.78;
    else width += fontSize * 0.6;
  }
  return width;
}

type SatoriFont = { name: string; data: Buffer; weight: 400 | 700; style: 'normal' };

let cachedAssets: Promise<{ fonts: SatoriFont[]; logoDataUri: string }> | null = null;

function loadAssets(): Promise<{ fonts: SatoriFont[]; logoDataUri: string }> {
  if (!cachedAssets) {
    cachedAssets = (async () => {
      const [regular, bold, logo] = await Promise.all([
        readFile(path.resolve(OG_FONT_FILES[0])),
        readFile(path.resolve(OG_FONT_FILES[1])),
        readFile(path.resolve('public/logo.png')),
      ]);
      return {
        fonts: [
          { name: 'Galmuri11', data: regular, weight: 400 as const, style: 'normal' as const },
          { name: 'Galmuri11', data: bold, weight: 700 as const, style: 'normal' as const },
        ],
        logoDataUri: `data:image/png;base64,${logo.toString('base64')}`,
      };
    })();
  }
  return cachedAssets;
}

function windowButton(label: string) {
  return {
    type: 'div',
    props: {
      style: {
        width: 28,
        height: 26,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#c6cbd1',
        border: '2px solid #0e1a2b',
        color: '#0e1a2b',
        fontSize: 16,
        fontWeight: 700,
      },
      children: label,
    },
  };
}

function buildCardElement(post: { slug: string; locale: Locale; title: string; categoryLabel: string }, logoDataUri: string) {
  const lines = wrapTitle(post.title, (t) => estimateWidth(t, TITLE_FONT_SIZE), TITLE_MAX_WIDTH, TITLE_MAX_LINES);
  return {
    type: 'div',
    props: {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#7eb6c2',
        fontFamily: 'Galmuri11',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '38px 64px',
            },
            children: {
              type: 'div',
              props: {
                style: {
                  width: 1072,
                  height: 494,
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: '#c6cbd1',
                  border: '3px solid #0e1a2b',
                  boxShadow: '8px 8px 0 #0e1a2b',
                },
                children: [
                  {
                    type: 'div',
                    props: {
                      style: {
                        height: 52,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0 16px',
                        backgroundImage:
                          'linear-gradient(180deg, #3d8ef7 0%, #0a5fe8 10%, #0058ee 45%, #0050e0 80%, #003fc0 100%)',
                        borderBottom: '3px solid #0e1a2b',
                      },
                      children: [
                        {
                          type: 'div',
                          props: {
                            style: { color: '#ffffff', fontSize: 22, fontWeight: 700 },
                            children: `${post.slug}.mdx`,
                          },
                        },
                        {
                          type: 'div',
                          props: {
                            style: { display: 'flex', gap: 6 },
                            children: [windowButton('_'), windowButton('□'), windowButton('×')],
                          },
                        },
                      ],
                    },
                  },
                  {
                    type: 'div',
                    props: {
                      style: {
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        padding: '36px 52px',
                        margin: 8,
                        backgroundColor: '#ffffff',
                        border: '2px solid #7a828c',
                      },
                      children: [
                        {
                          type: 'div',
                          props: {
                            style: {
                              display: 'flex',
                              alignSelf: 'flex-start',
                              padding: '8px 18px',
                              marginBottom: 28,
                              backgroundColor: '#dbe8ff',
                              borderLeft: '6px solid #0a5fe8',
                              color: '#0e1a2b',
                              fontSize: 24,
                              fontWeight: 700,
                            },
                            children: post.categoryLabel,
                          },
                        },
                        {
                          type: 'div',
                          props: {
                            style: { display: 'flex', flexDirection: 'column', gap: 10 },
                            children: lines.map((line) => ({
                              type: 'div',
                              props: {
                                style: {
                                  fontSize: TITLE_FONT_SIZE,
                                  fontWeight: 700,
                                  color: '#0e1a2b',
                                  lineHeight: 1.3,
                                  whiteSpace: 'nowrap',
                                },
                                children: line,
                              },
                            })),
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          },
        },
        {
          type: 'div',
          props: {
            style: {
              height: 60,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 28px',
              backgroundColor: '#c6cbd1',
              borderTop: '3px solid #0e1a2b',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'center', gap: 14 },
                  children: [
                    {
                      type: 'img',
                      props: { src: logoDataUri, width: 34, height: 34 },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: 24, fontWeight: 700, color: '#0e1a2b' },
                        children: SITE.title,
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    padding: '4px 14px',
                    backgroundColor: '#eef1f5',
                    border: '2px solid #7a828c',
                    fontSize: 18,
                    fontWeight: 700,
                    color: '#3d4a5c',
                  },
                  children: post.locale.toUpperCase(),
                },
              },
            ],
          },
        },
      ],
    },
  };
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

export type GenerateOgOptions = {
  maxBytes?: number;
};

/**
 * Renders 1200x630 share card PNGs for every post into `<outDir>/og/<locale>/<fileName>`,
 * reusing cached PNGs in `cacheDir` (SDD 4.10.8, 5.6.6, FR-148, FR-224, NFR-34, NFR-35).
 */
export async function generateOgImages(
  posts: Post[],
  cacheDir: string,
  outDir: string,
  options: GenerateOgOptions = {},
): Promise<{ created: number; copied: number }> {
  const maxBytes = options.maxBytes ?? MAX_OG_BYTES;
  const renderKey = ogRenderKey();
  const locales = [...new Set(posts.map((p) => p.locale))];
  const trees = new Map<Locale, CategoryNode[]>();
  await Promise.all(locales.map(async (locale) => trees.set(locale, await getTree(locale))));

  let created = 0;
  let copied = 0;

  for (const post of posts) {
    const categoryLabel = categoryLabelOf(trees.get(post.locale) ?? [], post.parent, post.category);
    const fileName = ogFileName({ locale: post.locale, slug: post.slug, title: post.title, categoryLabel }, renderKey);
    const cacheFile = path.join(cacheDir, post.locale, fileName);
    const outFile = path.join(outDir, 'og', post.locale, fileName);

    await mkdir(path.dirname(outFile), { recursive: true });

    if (await exists(cacheFile)) {
      await copyFile(cacheFile, outFile);
      copied++;
      continue;
    }

    const { fonts, logoDataUri } = await loadAssets();
    const element = buildCardElement({ slug: post.slug, locale: post.locale, title: post.title, categoryLabel }, logoDataUri);
    const svg = await satori(element as unknown as Parameters<typeof satori>[0], {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts,
    });
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();

    if (png.byteLength > maxBytes) {
      throw new Error(`OG image ${post.locale}/${fileName} exceeds ${maxBytes} bytes (${png.byteLength} bytes)`);
    }

    await mkdir(path.dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, png);
    await writeFile(outFile, png);
    created++;
  }

  console.log(`generate-og: ${created} created, ${copied} copied`);
  return { created, copied };
}
