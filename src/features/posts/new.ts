/** Whether a post's `YYYY-MM-DD` date matches the visitor's local `today` (SDD 4.10.7, 5.6.5, FR-147). */
export function isNew(date: string, today: string): boolean {
  return date.length > 0 && date === today;
}
