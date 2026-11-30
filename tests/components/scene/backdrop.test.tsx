import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Backdrop } from '../../../src/scene/Backdrop';
import { celestialPosition } from '../../../src/scene/geometry';
import { SceneProvider, useScene } from '../../../src/scene/SceneProvider';

const media = { reduce: false, listeners: [] as (() => void)[] };
const ctx = { draws: 0 };
let frames: FrameRequestCallback[] = [];

beforeEach(() => {
  media.reduce = false;
  media.listeners = [];
  ctx.draws = 0;
  frames = [];
  window.matchMedia = ((q: string) => ({
    get matches() {
      return q.includes('reduced-motion') ? media.reduce : false;
    },
    addEventListener: (_: string, l: () => void) => media.listeners.push(l),
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  // jsdom has no canvas; count the frames drawn through clearRect.
  HTMLCanvasElement.prototype.getContext = (() =>
    new Proxy({}, { get: (_, k) => (k === 'clearRect' ? () => ctx.draws++ : () => {}), set: () => true })) as never;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    if (frames[id - 1]) frames[id - 1] = () => {};
    frames = frames.filter((_, i) => i !== id - 1);
  });
  Object.assign(window, { innerWidth: 1920, innerHeight: 1080 });
  document.documentElement.dataset.theme = 'dark';
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const tick = (t: number) => act(() => frames.splice(0).forEach((cb) => cb(t)));

describe('Backdrop', () => {
  it('NFR-15 both layers are hidden from assistive technology', () => {
    const { container } = render(<Backdrop />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('canvas')).toBeTruthy();
  });

  it('NFR-31 the loop draws about 12 times a second and stops while the tab is hidden', () => {
    render(<Backdrop />);
    const start = ctx.draws;
    tick(0);
    tick(40); // under 80 ms: skipped
    tick(100);
    expect(ctx.draws - start).toBe(2);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(frames).toHaveLength(0);
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(frames.length).toBeGreaterThan(0);
  });

  it('NFR-31 reduced motion draws one still frame and does not loop', () => {
    media.reduce = true;
    render(<Backdrop />);
    expect(ctx.draws).toBe(1);
    expect(frames).toHaveLength(0);
  });
});

describe('SceneProvider', () => {
  it('FR-189, FR-222 five clicks on the moon at night turn the rabbit on', () => {
    let scene: ReturnType<typeof useScene> | null = null;
    function Probe() {
      scene = useScene();
      return null;
    }
    render(
      <SceneProvider>
        <Probe />
      </SceneProvider>,
    );
    const d = celestialPosition({ width: 1920, height: 1080, topBar: 0 });
    const moon = { x: d.x * 12, y: d.y * 12 };
    for (let i = 0; i < 4; i++) act(() => scene!.moonClick(moon));
    act(() => scene!.moonClick({ x: 5, y: 900 }));
    expect(scene!.rabbit).toBe(false);
    act(() => scene!.moonClick(moon));
    expect(scene!.rabbit).toBe(true);
  });

  it('FR-222 clicks by day do not count', () => {
    document.documentElement.dataset.theme = 'light';
    let scene: ReturnType<typeof useScene> | null = null;
    function Probe() {
      scene = useScene();
      return null;
    }
    render(
      <SceneProvider>
        <Probe />
      </SceneProvider>,
    );
    const d = celestialPosition({ width: 1920, height: 1080, topBar: 0 });
    for (let i = 0; i < 5; i++) act(() => scene!.moonClick({ x: d.x * 12, y: d.y * 12 }));
    expect(scene!.rabbit).toBe(false);
  });

  it('FR-189 writes nothing to localStorage or sessionStorage when turning the rabbit on', () => {
    localStorage.clear();
    sessionStorage.clear();
    let scene: ReturnType<typeof useScene> | null = null;
    function Probe() {
      scene = useScene();
      return null;
    }
    render(
      <SceneProvider>
        <Probe />
      </SceneProvider>,
    );
    const d = celestialPosition({ width: 1920, height: 1080, topBar: 0 });
    for (let i = 0; i < 5; i++) act(() => scene!.moonClick({ x: d.x * 12, y: d.y * 12 }));
    expect(scene!.rabbit).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('FR-189, NFR-31 repaints the static frame under reduced motion when the rabbit turns on', () => {
    media.reduce = true;
    let scene: ReturnType<typeof useScene> | null = null;
    function Probe() {
      scene = useScene();
      return null;
    }
    render(
      <SceneProvider>
        <Backdrop />
        <Probe />
      </SceneProvider>,
    );
    expect(ctx.draws).toBe(1);
    const d = celestialPosition({ width: 1920, height: 1080, topBar: 0 });
    for (let i = 0; i < 5; i++) act(() => scene!.moonClick({ x: d.x * 12, y: d.y * 12 }));
    expect(scene!.rabbit).toBe(true);
    expect(ctx.draws).toBe(2);
    expect(frames).toHaveLength(0);
  });
});
