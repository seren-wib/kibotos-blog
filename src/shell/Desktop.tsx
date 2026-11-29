'use client';
import type { MouseEvent } from 'react';
import { useScene } from '../scene/SceneProvider';
import { useWindows } from '../windows/useWindows';
import { DesktopIcon } from './DesktopIcon';
import { useDictionary, useShellData } from './ShellProvider';
import { useSelection } from './useSelection';

const FIXED = ['latest', 'glossary', 'playground', 'profile'] as const;

/** The area between the top bar and the taskbar: 8 icons in 2 columns, empty clicks clear (FR-2 ~ FR-7). */
export function Desktop() {
  const { tree } = useShellData();
  const dict = useDictionary();
  const { state, open } = useWindows();
  const { selectedId, select, clear } = useSelection();
  const { moonClick } = useScene();

  const empty = (e: MouseEvent) => {
    clear();
    moonClick({ x: e.clientX, y: e.clientY });
  };

  return (
    <div className="desktop" data-desktop="" onClick={empty}>
      <div className="desktop-icons">
        {FIXED.map((kind) => (
          <DesktopIcon
            key={kind}
            id={kind}
            name={dict.desktop[kind]}
            selected={selectedId === kind}
            phone={state.phone}
            onSelect={select}
            onOpen={() => open(kind)}
          />
        ))}
        {tree.slice(0, 4).map((node) => (
          <DesktopIcon
            key={node.key}
            id={node.key}
            name={node.label}
            sub={dict.count.posts(node.count)}
            selected={selectedId === node.key}
            phone={state.phone}
            onSelect={select}
            onOpen={() => open('folder', { parent: node.key, title: node.label })}
          />
        ))}
      </div>
    </div>
  );
}
