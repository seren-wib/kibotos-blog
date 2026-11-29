/** Viewport and top bar height in px (SDD 4.11.1). */
export type View = { width: number; height: number; topBar: number };

export type Theme = 'light' | 'dark';

/** One frame of the backdrop, in 160x90 picture coordinates (SDD 4.11.1). */
export type Scene = {
  theme: Theme;
  disc: { x: number; y: number; r: number };
  glow: number;
  stars: { x: number; y: number; alpha: number }[];
  meteors: { x: number; y: number; length: number; alpha: number }[];
  barn: number | null;
  rabbit: { frame: 0 | 1 } | null;
};
