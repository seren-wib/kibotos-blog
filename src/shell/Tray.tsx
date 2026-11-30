'use client';
import { formatDate, formatTime, useNow } from './clock';
import { NoticeBell } from './NoticeBell';
import { useDictionary } from './ShellProvider';

/** Notice bell, date and time, filled only in the browser and redrawn when each minute starts (FR-14, FR-15, FR-194, DR-10). */
export function Tray() {
  const dict = useDictionary();
  const now = useNow();

  return (
    <div role="group" aria-label={dict.taskbar.tray} className="tray">
      <NoticeBell />
      <div className="tray-clock">
        <time suppressHydrationWarning>{now ? formatDate(now) : ''}</time>
        <time suppressHydrationWarning>{now ? formatTime(now) : ''}</time>
      </div>
    </div>
  );
}
