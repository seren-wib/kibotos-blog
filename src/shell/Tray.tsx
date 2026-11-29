'use client';
import { useEffect, useState } from 'react';
import { formatDate, formatTime } from './clock';
import { useDictionary } from './ShellProvider';

/** Date and time, filled only in the browser and redrawn when each minute starts (FR-14, FR-15, DR-10). */
export function Tray() {
  const dict = useDictionary();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow(d);
      timer = setTimeout(tick, 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="group" aria-label={dict.taskbar.tray} className="tray">
      <time suppressHydrationWarning>{now ? formatDate(now) : ''}</time>
      <time suppressHydrationWarning>{now ? formatTime(now) : ''}</time>
    </div>
  );
}
