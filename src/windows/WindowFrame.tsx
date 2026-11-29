'use client';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { activeWindow } from './reducer';
import type { WindowState } from './types';
import { useWindowsContext } from './useWindows';

type Drag = { id: number; x: number; y: number; dx: number; dy: number };

/** Window frame: title bar, three window buttons and the body (SDD 7.2, FR-21 ~ FR-28, FR-112). */
export function WindowFrame({ window: w, title, children }: { window: WindowState; title?: string; children?: ReactNode }) {
  const { state, dispatch, labels, titleOf, defaultIds } = useWindowsContext();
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
          if (!(e.target as HTMLElement).closest('button')) dispatch({ type: 'toggleMaximize', id: w.id });
        }}
      >
        <span className="window-icon" data-icon={w.kind} aria-hidden="true" />
        <h2 id={headingId} className="window-title">
          {title ?? titleOf(w)}
        </h2>
        <button type="button" className="window-button" data-action="minimize" aria-label={labels.minimize}
          onClick={() => dispatch({ type: 'minimize', id: w.id })} />
        <button type="button" className="window-button" data-action={w.maximized ? 'restore' : 'maximize'}
          aria-label={w.maximized ? labels.restore : labels.maximize}
          onClick={() => dispatch({ type: 'toggleMaximize', id: w.id })} />
        <button type="button" className="window-button" data-action="close" aria-label={labels.close}
          onClick={() => dispatch({ type: 'close', id: w.id })} />
      </div>
      <div className="window-body">
        {w.status === 'loading' ? (
          <div className="window-loading" data-loading role="status">
            <svg className="window-hourglass" viewBox="0 0 16 16" width="32" height="32" aria-hidden="true">
              <path d="M3 1h10v2h-1v3l-2 2 2 2v3h1v2H3v-2h1v-3l2-2-2-2V3H3z" fill="currentColor" />
            </svg>
            <div className="window-progress" aria-hidden="true">
              <span />
            </div>
            <p>{labels.loading}</p>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
