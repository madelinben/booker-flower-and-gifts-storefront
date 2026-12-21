/** Current date (YYYY-MM-DD), hour and weekday (0 = Sunday) in the shop's time zone. */
export function londonNow(now = new Date()): { date: string; hour: number; weekday: number } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hour12: false, weekday: 'short' }).formatToParts(now).map((p) => [p.type, p.value]));
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { date: now.toLocaleDateString('en-CA', { timeZone: 'Europe/London' }), hour: Number(parts.hour) % 24, weekday };
}

/** `YYYY-MM-DD` shifted by whole days. Pure calendar maths in UTC, so no time-zone drift. */
export function addDaysIso(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
