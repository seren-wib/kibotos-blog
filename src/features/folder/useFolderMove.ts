'use client';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useWindows } from '../../windows/useWindows';

/**
 * Moves a folder window to another folder address in place (FR-54, FR-154): the window store
 * gets the new address and title, the router fetches the folder body (SDD 4.3.4).
 */
export function useFolderMove(): (windowId: string, path: string, title: string) => void {
  const { dispatch } = useWindows();
  const router = useRouter();
  return useCallback(
    (windowId, path, title) => {
      dispatch({ type: 'navigateFolder', id: windowId, path, title });
      router.push(path);
    },
    [dispatch, router],
  );
}
