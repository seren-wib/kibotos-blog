'use client';

import { useRef } from 'react';
import { useScrollDepth } from './scrollDepth';

/**
 * Points the scroll-depth hook at this post window's scroll area (SDD 4.10.13).
 * The marker itself is not shown.
 */
export function PostScrollDepth({ location }: { location: string }) {
  const area = useRef<HTMLElement | null>(null);
  useScrollDepth(area, location);
  return (
    <span
      ref={(node) => {
        area.current = node?.closest('.window-body') ?? null;
      }}
      hidden
    />
  );
}
