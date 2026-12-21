import type { VehicleClass } from '~/domain/route/driver-hours';
import { assertNever } from '~/utilities/assertNever';

/**
 * Daily walkaround check before a van sets off, from DVSA guidance. The driver is responsible for the van being safe;
 * dangerous defects must be fixed before driving. Items for equipment a van may not have can be marked "Not fitted".
 */
export const CHECK_RESULTS = ['ok', 'defect', 'na'] as const;
export type CheckResult = (typeof CHECK_RESULTS)[number];
export const CHECK_RESULT_LABEL: Record<CheckResult, string> = { ok: 'OK', defect: 'Defect', na: 'Not fitted' };

export interface CheckItem { id: string; area: 'Inside' | 'Outside'; label: string; detail: string; optional?: true }

const VAN_ITEMS: CheckItem[] = [
  { id: 'front-view', area: 'Inside', label: 'Mirrors, cameras and windscreen', detail: 'Clear, undamaged and secure; nothing blocking the wiper area.' },
  { id: 'wipers', area: 'Inside', label: 'Washers and wipers', detail: 'Both work; washer fluid topped up.' },
  { id: 'warning-lights', area: 'Inside', label: 'Dashboard warning lights', detail: 'All work, including ABS, airbag and parking brake.' },
  { id: 'steering', area: 'Inside', label: 'Steering', detail: 'Moves freely with no excess play; power steering works.' },
  { id: 'horn', area: 'Inside', label: 'Horn', detail: 'Sounds when pressed.' },
  { id: 'brakes', area: 'Inside', label: 'Brakes', detail: 'Footwell clear; foot and parking brakes work without excess travel.' },
  { id: 'seats', area: 'Inside', label: 'Seats and seat belts', detail: 'Seats secure; belts undamaged, lock and retract.' },
  { id: 'lights', area: 'Outside', label: 'Lights and indicators', detail: 'All work; lenses fitted, clean and the right colour.' },
  { id: 'fluids', area: 'Outside', label: 'Fluids, fuel and oil', detail: 'Levels correct, fuel cap secure, no leaks.' },
  { id: 'battery', area: 'Outside', label: 'Battery', detail: 'Secure, in good condition, not leaking.' },
  { id: 'bodywork', area: 'Outside', label: 'Bodywork and doors', detail: 'Doors close and latch; no sharp edges or loose panels.' },
  { id: 'tyres', area: 'Outside', label: 'Tyres and wheels', detail: 'Wheels secure; legal tread, right pressure, no cuts or bulges.' },
  { id: 'load', area: 'Outside', label: 'Load', detail: 'Flowers and boxes secured so nothing shifts; doors lock.' },
  { id: 'exhaust', area: 'Outside', label: 'Exhaust', detail: 'No leaks, excess smoke or noise.' },
  { id: 'plates', area: 'Outside', label: 'Number plates', detail: 'Correct, secure, clean and readable.' },
  { id: 'adblue', area: 'Outside', label: 'AdBlue', detail: 'Diesel vans: enough fluid.', optional: true },
  { id: 'tow-bar', area: 'Outside', label: 'Tow bar and trailer', detail: 'Secure, electrics work, breakaway cable fitted.', optional: true },
  { id: 'equipment', area: 'Outside', label: 'Other equipment', detail: 'Tail lift or racking secure and working.', optional: true },
];

const HEAVY_ITEMS: CheckItem[] = [
  { id: 'tachograph', area: 'Inside', label: 'Tachograph', detail: 'Driver card inserted, working, printer roll fitted.' },
  { id: 'height', area: 'Inside', label: 'Vehicle height', detail: 'Height marker in the cab is correct for the load.' },
  { id: 'wheel-fixings', area: 'Outside', label: 'Wheel fixings', detail: 'No missing or loose nuts; indicators aligned.' },
  { id: 'spray', area: 'Outside', label: 'Spray suppression', detail: 'Mud flaps and spray guards secure.' },
];

export const CHECK_SOURCES: Record<VehicleClass, { label: string; url: string }> = {
  light: { label: 'GOV.UK: van daily walkaround checks', url: 'https://www.gov.uk/guidance/carry-out-van-daily-walkaround-checks' },
  heavy: { label: 'GOV.UK: HGV daily walkaround checks', url: 'https://www.gov.uk/guidance/carry-out-daily-heavy-goods-vehicle-hgv-walkaround-checks' },
};

export function checkItems(vehicle: VehicleClass): CheckItem[] {
  switch (vehicle) {
    case 'light': return VAN_ITEMS;
    case 'heavy': return [...VAN_ITEMS, ...HEAVY_ITEMS];
    default: return assertNever(vehicle);
  }
}

export interface VehicleCheck { completedAt: string; driverEmail: string | null; results: Record<string, CheckResult>; notes: string }

export type CheckState =
  | { state: 'missing' }
  | { state: 'incomplete'; remaining: CheckItem[] }
  | { state: 'defects'; defects: CheckItem[] }
  | { state: 'passed'; completedAt: string };

/** Start Route needs a finished check with no defects. "Not fitted" only counts for optional items. Any defect wins. */
export function evaluateCheck(vehicle: VehicleClass, check: VehicleCheck | null): CheckState {
  if (!check) return { state: 'missing' };
  const items = checkItems(vehicle);
  // A defect stops the van whatever is left to check, so it is reported first.
  const defects = items.filter((i) => check.results[i.id] === 'defect');
  if (defects.length) return { state: 'defects', defects };
  const remaining = items.filter((i) => {
    const r = check.results[i.id];
    return r === undefined || (r === 'na' && !i.optional);
  });
  return remaining.length ? { state: 'incomplete', remaining } : { state: 'passed', completedAt: check.completedAt };
}
