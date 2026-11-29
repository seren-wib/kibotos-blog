const two = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` in the device time zone (FR-14, DR-10). */
export function formatDate(now: Date): string {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** `HH:MM` in the device time zone (FR-15). */
export function formatTime(now: Date): string {
  return `${two(now.getHours())}:${two(now.getMinutes())}`;
}
