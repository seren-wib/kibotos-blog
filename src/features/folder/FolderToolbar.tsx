'use client';
import { Fragment } from 'react';
import { useDictionary } from '../../shell/ShellProvider';
import { useFolderMove } from './useFolderMove';
import './folder.css';

/**
 * The tool line of the categories and folder windows (SDD 7.5.1): "Up" and the path of top
 * category and category names. "Up" is disabled where there is no level above (FR-51, FR-154).
 */
export function FolderToolbar({
  crumbs,
  up,
  windowId,
}: {
  crumbs: string[];
  up: { href: string; title: string } | null;
  windowId?: string;
}) {
  const t = useDictionary().folder;
  const move = useFolderMove();
  return (
    <div className="folder-toolbar">
      <button
        type="button"
        className="list-button"
        disabled={!up || !windowId}
        onClick={() => up && windowId && move(windowId, up.href, up.title)}
      >
        <span aria-hidden="true">▲ </span>
        {t.up}
      </button>
      <nav className="folder-path" aria-label={t.path} data-folder-path="">
        {crumbs.map((c, i) => (
          <Fragment key={c}>
            {i > 0 && <span aria-hidden="true">&gt;</span>}
            <span>{c}</span>
          </Fragment>
        ))}
      </nav>
    </div>
  );
}
