import { useEffect, useState } from 'react';

const two = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` in the device time zone (FR-14, DR-10). */
export function formatDate(now: Date): string {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** `HH:MM` in the device time zone (FR-15). */
export function formatTime(now: Date): string {
  return `${two(now.getHours())}:${two(now.getMinutes())}`;
}

/**
 * Current device time, null in server HTML and refreshed at the start of every minute
 * (SDD 5.6.5, DR-10). Shared by the tray clock, unread notices, NEW! badge, and consent expiry.
 */
export function useNow(): Date | null {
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

  return now;
}
