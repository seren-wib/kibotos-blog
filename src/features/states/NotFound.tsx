'use client';
import { useEffect } from 'react';
import { useWindows } from '../../windows/useWindows';

/**
 * Drawn by `app/[locale]/not-found.tsx`. It draws nothing and makes the error dialog the window
 * of the address (SDD 4.1.6, FR-114): an unknown post or folder slug looks like a window address
 * to `initialState`, so its direct entry window is replaced here.
 */
export function NotFound() {
  const { dispatch } = useWindows();
  useEffect(() => {
    dispatch({ type: 'notFound' });
  }, [dispatch]);
  return null;
}
