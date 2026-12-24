import type { Point } from '~/domain/route/route-planner';
import type { Travel } from '~/domain/route/travel-estimate';

export interface Place extends Point { label: string }
export type StopStatus = 'PENDING' | 'DELIVERED' | 'FAILED';
export const BREAK_KINDS = ['lunch', 'rest'] as const;
export type BreakKind = (typeof BREAK_KINDS)[number];

/** One entry in a van's day, in driving order. A break ends one sub-route and starts the next. */
export type PlanItem =
  | { type: 'stop'; id: number; label: string; point: Point; status: StopStatus }
  | { type: 'break'; id: number; kind: BreakKind; minutes: number; place: Place | null };

export interface DayInput {
  start: Place;
  end: Place;
  /** Minutes after midnight the van leaves. */
  departMinutes: number;
  /** Minutes spent at each stop (parking, handover). Counts as work, not driving. */
  serviceMinutes: number;
  items: PlanItem[];
  travel: (from: Point, to: Point) => Travel;
}

export interface TimelineEntry { item: PlanItem; subRoute: number; driveMinutes: number; driveMetres: number; arriveMinutes: number; leaveMinutes: number }

export interface SubRoute { index: number; from: Place; stops: (Point & { label: string; id: number })[]; to: Place | null }

export interface DayTimeline {
  entries: TimelineEntry[];
  /** Final drive back to `end`. */
  returnDriveMinutes: number;
  finishMinutes: number;
  subRoutes: SubRoute[];
  totals: { drivingMinutes: number; workingMinutes: number; breakMinutes: number; dutySpanMinutes: number; metres: number };
  /** Driving minutes between breaks of at least `minimum` minutes, for the hours checks. */
  drivingStretches: (minimum: number) => number[];
  /** Working minutes (driving + stops) between breaks of at least `minimum` minutes. */
  workingStretches: (minimum: number) => number[];
  breaks: { minutes: number; afterWorkMinutes: number; beforeEndMinutes: number }[];
}

const minutes = (t: Travel) => Math.ceil(t.seconds / 60);

/** Walk the day in order: drive, then stop or break, and so on, then drive home. */
export function buildTimeline(input: DayInput): DayTimeline {
  const entries: TimelineEntry[] = [];
  const subRoutes: SubRoute[] = [{ index: 0, from: input.start, stops: [], to: null }];
  const segments: { kind: 'drive' | 'work' | 'break'; minutes: number }[] = [];
  let here: Point = input.start;
  let clock = input.departMinutes;
  let metres = 0;

  for (const item of input.items) {
    const current = subRoutes[subRoutes.length - 1];
    if (item.type === 'stop') {
      const leg = input.travel(here, item.point);
      const drive = minutes(leg);
      segments.push({ kind: 'drive', minutes: drive }, { kind: 'work', minutes: input.serviceMinutes });
      const arrive = clock + drive;
      clock = arrive + input.serviceMinutes;
      metres += leg.metres;
      entries.push({ item, subRoute: current.index, driveMinutes: drive, driveMetres: leg.metres, arriveMinutes: arrive, leaveMinutes: clock });
      current.stops.push({ ...item.point, label: item.label, id: item.id });
      here = item.point;
    } else {
      const leg = item.place ? input.travel(here, item.place) : { seconds: 0, metres: 0 };
      const drive = minutes(leg);
      if (drive) segments.push({ kind: 'drive', minutes: drive });
      segments.push({ kind: 'break', minutes: item.minutes });
      const arrive = clock + drive;
      clock = arrive + item.minutes;
      metres += leg.metres;
      entries.push({ item, subRoute: current.index, driveMinutes: drive, driveMetres: leg.metres, arriveMinutes: arrive, leaveMinutes: clock });
      current.to = item.place;
      const from = item.place ?? { ...here, label: 'Break stop' };
      subRoutes.push({ index: current.index + 1, from, stops: [], to: null });
      here = from;
    }
  }
  const home = input.travel(here, input.end);
  const returnDrive = minutes(home);
  segments.push({ kind: 'drive', minutes: returnDrive });
  metres += home.metres;
  subRoutes[subRoutes.length - 1].to = input.end;
  const finish = clock + returnDrive;

  const sum = (kind: 'drive' | 'work' | 'break') => segments.filter((s) => s.kind === kind).reduce((t, s) => t + s.minutes, 0);
  const driving = sum('drive');
  const working = driving + sum('work');
  const stretches = (count: (s: { kind: string }) => boolean) => (minimum: number) => {
    const out = [0];
    for (const s of segments) {
      if (s.kind === 'break' && s.minutes >= minimum) out.push(0);
      else if (count(s)) out[out.length - 1] += s.minutes;
    }
    return out;
  };
  let workedSoFar = 0;
  const breaks: DayTimeline['breaks'] = [];
  for (const s of segments) {
    if (s.kind === 'break') breaks.push({ minutes: s.minutes, afterWorkMinutes: workedSoFar, beforeEndMinutes: 0 });
    else workedSoFar += s.minutes;
  }
  for (const b of breaks) b.beforeEndMinutes = working - b.afterWorkMinutes;

  return {
    entries, returnDriveMinutes: returnDrive, finishMinutes: finish, subRoutes,
    totals: { drivingMinutes: driving, workingMinutes: working, breakMinutes: sum('break'), dutySpanMinutes: finish - input.departMinutes, metres },
    drivingStretches: stretches((s) => s.kind === 'drive'),
    workingStretches: stretches((s) => s.kind !== 'break'),
    breaks,
  };
}

const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
/** Minutes after midnight as a 24-hour clock time (08:30). */
export const clockLabel = (m: number) => CLOCK.format(new Date(Date.UTC(2000, 0, 1, 0, m)));
export const durationLabel = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`);
