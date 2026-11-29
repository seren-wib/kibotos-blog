'use client';
import { useCallback, useState } from 'react';

/** One selected item at a time. The desktop and each folder window keep their own (FR-4, FR-5). */
export function useSelection(): { selectedId: string | null; select: (id: string) => void; clear: () => void } {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const select = useCallback((id: string) => setSelectedId(id), []);
  const clear = useCallback(() => setSelectedId(null), []);
  return { selectedId, select, clear };
}
