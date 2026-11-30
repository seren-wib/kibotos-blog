'use client';
import { useEffect, useRef } from 'react';
import { draw } from './draw';
import { sceneAt } from './effects';
import { PICTURE_H, PICTURE_W } from './geometry';
import { useScene } from './SceneProvider';
import { readTheme, readView } from './view';
import './scene.css';

const FRAME_MS = 80;
const REDUCE = '(prefers-reduced-motion: reduce)';

/**
 * The day or night picture and the light canvas, both `aria-hidden` (FR-178, NFR-15).
 * The loop runs about 12 times a second, stops while the tab is hidden, and draws one
 * still frame at t = 0 under reduced motion (SDD 4.11.4, NFR-31).
 */
export function Backdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { rabbit } = useScene();
  const rabbitRef = useRef(rabbit);
  const repaintRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return; // No 2D context: the picture layer alone shows.
    const reduce = matchMedia(REDUCE);
    let frame = 0;
    let last = -Infinity;

    const paint = (t: number) => draw(ctx, sceneAt(readTheme(), t, readView(), rabbitRef.current));
    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      if (t - last < FRAME_MS) return;
      last = t;
      paint(t);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const start = () => {
      stop();
      if (reduce.matches) paint(0);
      else if (!document.hidden) frame = requestAnimationFrame(loop);
    };
    // Theme, size and rabbit changes repaint the still frame; the running loop picks them up by itself.
    const repaint = () => {
      if (reduce.matches) paint(0);
    };
    repaintRef.current = repaint;

    start();
    reduce.addEventListener('change', start);
    document.addEventListener('visibilitychange', start);
    window.addEventListener('resize', repaint);
    const observer = new MutationObserver(repaint);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      repaintRef.current = null;
      stop();
      reduce.removeEventListener('change', start);
      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('resize', repaint);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const changed = rabbitRef.current !== rabbit;
    rabbitRef.current = rabbit;
    if (changed) repaintRef.current?.();
  }, [rabbit]);

  return (
    <div className="backdrop" aria-hidden="true">
      <div className="backdrop-picture" />
      <canvas ref={canvas} className="backdrop-canvas" width={PICTURE_W} height={PICTURE_H} />
    </div>
  );
}
