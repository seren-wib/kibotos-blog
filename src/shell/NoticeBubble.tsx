'use client';
import { useDictionary } from './ShellProvider';
import type { NoticeRef } from './types';

/** Unread notice bubble floating above the tray (SDD 4.10.4, FR-197 ~ FR-199). */
export function NoticeBubble({
  notice,
  onOpen,
  onDismiss,
}: {
  notice: NoticeRef;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  const dict = useDictionary();
  return (
    <div className="notice-bubble" role="status">
      <button type="button" className="notice-bubble-body" onClick={onOpen}>
        {notice.title}
      </button>
      <button
        type="button"
        className="notice-bubble-close"
        aria-label={dict.window.close}
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
      >
        ×
      </button>
    </div>
  );
}
