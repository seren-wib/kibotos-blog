function parts(iso: string, timeZone: string): { date: string; time: string } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(new Date(iso))) map[p.type] = p.value;
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
  };
}

/** Formats a maintenance window in the visitor's device time zone (SDD 4.10.3, 5.6.3, FR-196). */
export function formatRange(start: string, end: string, timeZone: string): string {
  const s = parts(start, timeZone);
  const e = parts(end, timeZone);
  return s.date === e.date ? `${s.date} ${s.time} ~ ${e.time}` : `${s.date} ${s.time} ~ ${e.date} ${e.time}`;
}
