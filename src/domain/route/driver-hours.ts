import type { DayTimeline } from '~/domain/route/day-plan';
import { assertNever } from '~/utilities/assertNever';

/**
 * UK drivers' hours guardrails for one van day (Great Britain; Northern Ireland has its own rules).
 * light = goods vehicle up to 3.5 t (GB domestic rules + Working Time Regulations 1998).
 * heavy = over 3.5 t (assimilated rules, Regulation 561/2006 as it has effect in the UK + Road Transport WTR 2005).
 * These are planning checks, not legal advice: the operator stays responsible for compliance.
 */
export const VEHICLE_CLASSES = ['light', 'heavy'] as const;
export type VehicleClass = (typeof VEHICLE_CLASSES)[number];
export const VEHICLE_CLASS_LABEL: Record<VehicleClass, string> = {
  light: 'Van up to 3.5 t (GB domestic rules)',
  heavy: 'Over 3.5 t (assimilated rules, tachograph)',
};

export type CheckLevel = 'ok' | 'warning' | 'error' | 'info';
export interface HoursCheck { id: string; level: CheckLevel; title: string; detail: string; source: { label: string; url: string } }

const GB_DOMESTIC = { label: 'GOV.UK: GB domestic rules', url: 'https://www.gov.uk/guidance/drivers-hours-goods-vehicles/2-great-britain-domestic-rules' };
const WTR = { label: 'Working Time Regulations 1998, reg. 12', url: 'https://www.legislation.gov.uk/uksi/1998/1833/regulation/12' };
const WTR_REST = { label: 'GOV.UK: rest breaks at work', url: 'https://www.gov.uk/rest-breaks-work' };
const HIGHWAY_CODE = { label: 'Highway Code rule 91', url: 'https://www.gov.uk/guidance/the-highway-code/rules-for-drivers-and-motorcyclists-89-to-102' };
const ASSIMILATED = { label: 'GOV.UK: assimilated rules', url: 'https://www.gov.uk/drivers-hours/eu-rules' };
const RTWTR = { label: 'GOV.UK: working time for mobile workers', url: 'https://www.gov.uk/government/publications/working-time-regulations-for-mobile-workers/working-time-rules-lorry-bus-and-coach-drivers-and-crew' };

const h = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
const pass = (ok: boolean, fail: 'warning' | 'error'): CheckLevel => (ok ? 'ok' : fail);

function lightChecks(day: DayTimeline): HoursCheck[] {
  const { drivingMinutes, workingMinutes } = day.totals;
  const longestStretch = Math.max(...day.drivingStretches(15));
  const midDayBreak = day.breaks.some((b) => b.minutes >= 20 && b.afterWorkMinutes > 0 && b.beforeEndMinutes > 0);
  return [
    { id: 'gb-driving-10h', level: pass(drivingMinutes <= 600, 'error'), title: `Driving ${h(drivingMinutes)} of 10h`, detail: 'GB domestic rules: no more than 10 hours driving in a day.', source: GB_DOMESTIC },
    { id: 'gb-duty-11h', level: pass(workingMinutes <= 660, 'error'), title: `Duty ${h(workingMinutes)} of 11h`, detail: 'GB domestic rules: no more than 11 hours on duty in a day for goods vehicles.', source: GB_DOMESTIC },
    {
      id: 'wtr-20min', level: workingMinutes <= 360 ? 'ok' : pass(midDayBreak, 'error'),
      title: workingMinutes <= 360 ? 'Under 6h work: no statutory break needed' : midDayBreak ? 'Has a 20-minute mid-day break' : 'Needs a 20-minute break',
      detail: 'Working more than 6 hours gives a right to an uninterrupted 20-minute break, taken during the day, not at the start or end.', source: WTR,
    },
    { id: 'highway-code-2h', level: pass(longestStretch <= 120, 'warning'), title: `Longest drive without a 15-minute break: ${h(longestStretch)}`, detail: 'The Highway Code recommends a break of at least 15 minutes after every 2 hours of driving.', source: HIGHWAY_CODE },
    { id: 'wtr-daily-rest', level: 'info', title: 'Leave 11 hours rest before the next shift', detail: 'Workers are entitled to 11 consecutive hours of rest in each 24 hours.', source: WTR_REST },
  ];
}

/** Breaks taken as 45, or 15 then 30, reset the 4h30 driving clock. */
function longestAssimilatedStretch(day: DayTimeline): number {
  const breaks = day.breaks.filter((b) => b.minutes >= 15);
  let longest = 0;
  let current = 0;
  let had15 = false;
  const stretches = day.drivingStretches(15);
  stretches.forEach((driving, i) => {
    current += driving;
    longest = Math.max(longest, current);
    const b = breaks[i];
    if (!b) return;
    if (b.minutes >= 45 || (had15 && b.minutes >= 30)) { current = 0; had15 = false; }
    else if (b.minutes >= 15) had15 = true;
  });
  return longest;
}

function heavyChecks(day: DayTimeline): HoursCheck[] {
  const { drivingMinutes, workingMinutes } = day.totals;
  const stretch = longestAssimilatedStretch(day);
  const breakTotal = day.breaks.filter((b) => b.minutes >= 15).reduce((t, b) => t + b.minutes, 0);
  const needed = workingMinutes > 540 ? 45 : workingMinutes > 360 ? 30 : 0;
  const longestWork = Math.max(...day.workingStretches(15));
  return [
    { id: 'eu-4h30', level: pass(stretch <= 270, 'error'), title: `Longest driving before a 45-minute break: ${h(stretch)} of 4h30`, detail: 'After 4h30 driving take a 45-minute break (or 15 then 30 minutes).', source: ASSIMILATED },
    { id: 'eu-9h', level: drivingMinutes <= 540 ? 'ok' : drivingMinutes <= 600 ? 'warning' : 'error', title: `Driving ${h(drivingMinutes)} of 9h`, detail: 'Daily driving up to 9 hours, extendable to 10 hours twice a week.', source: ASSIMILATED },
    { id: 'rtwtr-breaks', level: pass(breakTotal >= needed && longestWork <= 360, 'error'), title: needed ? `Breaks ${breakTotal}m of ${needed}m needed` : 'Under 6h work', detail: 'No more than 6 hours work without a break; 30 minutes of breaks for 6–9 hours, 45 for over 9; each break at least 15 minutes.', source: RTWTR },
    { id: 'tachograph', level: 'info', title: 'Tachograph needed', detail: 'Vehicles in scope of the assimilated rules must record driving on a tachograph.', source: ASSIMILATED },
  ];
}

export function checkDriverHours(day: DayTimeline, vehicle: VehicleClass): HoursCheck[] {
  switch (vehicle) {
    case 'light': return lightChecks(day);
    case 'heavy': return heavyChecks(day);
    default: return assertNever(vehicle);
  }
}

/** Blocking problems first, so the planner can say "fix these before you set off". */
export const blockingChecks = (checks: HoursCheck[]) => checks.filter((c) => c.level === 'error');
