'use client';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { FetchError } from '../features/states/FetchError';
import { LoadingPane } from '../features/states/LoadingPane';
import { activeWindow } from './reducer';
import type { WindowState } from './types';
import { useWindowsContext } from './useWindows';

type Drag = { id: number; x: number; y: number; dx: number; dy: number };

/** Dialog frames: fixed size, only the close button (SDD 7.12.2, 4.10.6). */
const DIALOGS: readonly WindowState['kind'][] = ['error', 'info'];

/** Window frame: title bar, three window buttons and the body (SDD 7.2, FR-21 ~ FR-28, FR-112, 4.1.2). */
export function WindowFrame({ window: w, title, children }: { window: WindowState; title?: string; children?: ReactNode }) {
  const { state, dispatch, retry, labels, titleOf, defaultIds } = useWindowsContext();
  const dialog = DIALOGS.includes(w.kind);
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);
  const active = activeWindow(state)?.id === w.id;
  const headingId = `window-title-${w.id}`;

  const onBarDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || w.maximized || (e.target as HTMLElement).closest('button')) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onBarMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !ref.current) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    // Only the transform changes while dragging; state changes once on release (4.1.5).
    ref.current.style.transform = `translate(${d.dx}px, ${d.dy}px)`;
  };
  const onBarUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (ref.current) ref.current.style.transform = '';
    if (d.dx || d.dy) dispatch({ type: 'move', id: w.id, dx: d.dx, dy: d.dy });
  };

  return (
    <section
      ref={ref}
      className="window"
      aria-labelledby={headingId}
      hidden={w.minimized}
      data-window-id={w.id}
      data-kind={w.kind}
      data-active={active}
      data-maximized={w.maximized}
      data-status={w.status}
      data-dialog={dialog ? '' : undefined}
      data-default-window={defaultIds.has(w.id) ? '' : undefined}
      style={{ left: w.rect.x, top: w.rect.y, width: w.rect.w, height: w.rect.h, zIndex: w.z }}
      onPointerDown={() => dispatch({ type: 'focus', id: w.id })}
    >
      <div
        className="window-bar"
        data-title-bar
        onPointerDown={onBarDown}
        onPointerMove={onBarMove}
        onPointerUp={onBarUp}
        onPointerCancel={onBarUp}
        onDoubleClick={(e) => {
          if (!dialog && !(e.target as HTMLElement).closest('button')) dispatch({ type: 'toggleMaximize', id: w.id });
        }}
      >
        <span className="window-icon" data-icon={w.kind} aria-hidden="true" />
        <h2 id={headingId} className="window-title">
          {title ?? titleOf(w)}
        </h2>
        {!dialog && (
          <>
            <button type="button" className="window-button" data-action="minimize" aria-label={labels.minimize}
              onClick={() => dispatch({ type: 'minimize', id: w.id })}>_</button>
            <button type="button" className="window-button" data-action={w.maximized ? 'restore' : 'maximize'}
              aria-label={w.maximized ? labels.restore : labels.maximize}
              onClick={() => dispatch({ type: 'toggleMaximize', id: w.id })}>{w.maximized ? '❐' : '□'}</button>
          </>
        )}
        <button type="button" className="window-button" data-action="close" aria-label={labels.close}
          onClick={() => dispatch({ type: 'close', id: w.id })}>×</button>
      </div>
      <div className="window-body">
        {w.status === 'loading' ? (
          <LoadingPane label={labels.loading} />
        ) : w.status === 'error' ? (
          <FetchError message={labels.failed} retry={labels.retry} onRetry={() => retry(w.id)} />
        ) : (
          children
        )}
      </div>
    </section>
  );
}
