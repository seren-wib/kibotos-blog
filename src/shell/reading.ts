// Reading settings of the post window: font and text size (SDD 4.2.8, FR-289 ~ FR-291).

export const READING_FONTS = ['noto-sans-kr', 'ibm-plex-sans-kr', 'nanum-gothic', 'nanum-myeongjo', 'galmuri11'] as const;
export const READING_SIZES = ['14', '16', '18', '20'] as const;

export type ReadingFont = (typeof READING_FONTS)[number];
export type ReadingSize = (typeof READING_SIZES)[number];

export const DEFAULT_READING: { font: ReadingFont; size: ReadingSize } = { font: 'noto-sans-kr', size: '16' };

export const READING_FONT_KEY = 'reading-font';
export const READING_SIZE_KEY = 'reading-size';

/** The `font-family` list of each font, the same as `tokens.css` uses. Menu items draw in it. */
export const FONT_FAMILY: Record<ReadingFont, string> = {
  'noto-sans-kr': "'Noto Sans KR', sans-serif",
  'ibm-plex-sans-kr': "'IBM Plex Sans KR', sans-serif",
  'nanum-gothic': "'Nanum Gothic', sans-serif",
  'nanum-myeongjo': "'Nanum Myeongjo', serif",
  galmuri11: 'Galmuri11, Gulim, sans-serif',
};

export const isReadingFont = (v: unknown): v is ReadingFont => (READING_FONTS as readonly unknown[]).includes(v);
export const isReadingSize = (v: unknown): v is ReadingSize => (READING_SIZES as readonly unknown[]).includes(v);

// Kept as one literal so it is the same string on every build (FR-291). Unknown values set nothing,
// so the defaults in tokens.css apply.
const INIT = `(function(){var d=document.documentElement,f,s;try{f=localStorage.getItem('${READING_FONT_KEY}');s=localStorage.getItem('${READING_SIZE_KEY}')}catch(e){return}if(${JSON.stringify(READING_FONTS)}.indexOf(f)>=0)d.setAttribute('data-reading-font',f);if(${JSON.stringify(READING_SIZES)}.indexOf(s)>=0)d.setAttribute('data-reading-size',s)})()`;

/** Inline `<head>` script that sets the reading attributes before the first paint (FR-291). */
export function readingInitScript(): string {
  return INIT;
}
