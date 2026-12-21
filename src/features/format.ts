export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** `2026-12-21` → `21 Dec 2026`. */
export const formatDay = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
const STAMP = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
/** ISO timestamp → `21 Dec, 08:12` London time. */
export const formatStamp = (iso: string) => STAMP.format(new Date(iso));
export const ROLE_LABEL = { admin: 'Admin', driver: 'Driver' } as const;
