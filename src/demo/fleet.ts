import type { OrderDetail } from '~/data/Order/order-dal';
import { demoLocate, type DemoItem, type DemoRoute, type DemoState, type PlaceKind, type SavedPlace, type Van } from '~/demo/demo-seed';
import { readDemo, updateDemo } from '~/demo/demo-store';
import { liverpoolDistrict } from '~/domain/delivery/delivery-rules';
import { canTransition } from '~/domain/order/order-transitions';
import { sweepAssign } from '~/domain/route/assign-vans';
import { buildTimeline, type BreakKind, type DayTimeline, type PlanItem } from '~/domain/route/day-plan';
import { blockingChecks, checkDriverHours, type HoursCheck, type VehicleClass } from '~/domain/route/driver-hours';
import { planByCost, type Point } from '~/domain/route/route-planner';
import { estimateTravel } from '~/domain/route/travel-estimate';
import { evaluateCheck, type CheckResult, type CheckState } from '~/domain/route/vehicle-check';

/**
 * Demo fleet and route planning, run in the browser on the test data. Travel times come from `estimateTravel`
 * (the live Worker uses the Google Routes matrix); hours checks from `domain/route/driver-hours`.
 */

export const office = (s: DemoState): SavedPlace => s.places.find((p) => p.id === s.officePlaceId) ?? s.places[0];
export const placeOf = (s: DemoState, id: number | null) => (id === null ? null : s.places.find((p) => p.id === id) ?? null);
const vanOf = (s: DemoState, id: number) => s.vans.find((v) => v.id === id);
const orderOf = (s: DemoState, id: number) => s.orders.find((o) => o.id === id);

/** Where to draw an order: its stored coordinates, else its district centre (the demo's stand-in for geocoding). */
export function pointOf(s: DemoState, o: OrderDetail): Point & { estimated: boolean } {
  if (o.lat !== null && o.lng !== null) return { lat: o.lat, lng: o.lng, estimated: false };
  const guess = demoLocate(liverpoolDistrict(o.postcode), o.externalRef) ?? office(s);
  return { lat: guess.lat, lng: guess.lng, estimated: true };
}

export const vanOfOrder = (s: DemoState, orderId: number) => s.assignments.find((a) => a.orderId === orderId)?.vanId ?? null;
export const routeOfOrder = (s: DemoState, orderId: number) => s.routes.find((r) => r.items.some((i) => i.type === 'stop' && i.orderId === orderId)) ?? null;

// ---------- Day board ----------

const ON_BOARD = new Set(['READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED']);

export interface VanDay { van: Van; orders: OrderDetail[]; route: DemoRoute | null }
export function dayBoard(date: string): { vans: VanDay[]; unassigned: OrderDetail[]; notReady: OrderDetail[] } {
  const s = readDemo();
  const day = s.orders.filter((o) => o.deliveryDate === date);
  const board = day.filter((o) => ON_BOARD.has(o.status));
  return {
    vans: s.vans.filter((v) => v.active).map((van) => ({
      van,
      orders: board.filter((o) => vanOfOrder(s, o.id) === van.id),
      route: s.routes.find((r) => r.vanId === van.id && r.routeDate === date) ?? null,
    })),
    unassigned: board.filter((o) => o.status === 'READY' && vanOfOrder(s, o.id) === null),
    notReady: day.filter((o) => o.status === 'PAID' || o.status === 'PREPARING'),
  };
}

export function assignOrder(orderId: number, vanId: number | null): string | null {
  const s = readDemo();
  const route = routeOfOrder(s, orderId);
  if (route && route.status !== 'planned') return 'This order is already on a van that has set off.';
  updateDemo((draft) => {
    draft.assignments = draft.assignments.filter((a) => a.orderId !== orderId);
    if (vanId !== null) draft.assignments.push({ orderId, vanId });
    for (const r of draft.routes) if (r.status === 'planned') r.items = r.items.filter((i) => i.type !== 'stop' || i.orderId !== orderId);
  });
  return null;
}

/** Share the unassigned ready orders between vans that have room and have not set off, by neighbourhood. */
export function autoAssign(date: string): number {
  const s = readDemo();
  const { vans, unassigned } = dayBoard(date);
  const open = vans.filter((v) => v.route?.status !== 'started' && v.route?.status !== 'finished')
    .map((v) => ({ id: v.van.id, capacity: Math.max(0, v.van.capacity - v.orders.length) }))
    .filter((v) => v.capacity > 0);
  const { assigned } = sweepAssign(office(s), unassigned.map((o) => ({ id: o.id, point: pointOf(s, o) })), open);
  updateDemo((draft) => { for (const [orderId, vanId] of assigned) draft.assignments.push({ orderId, vanId }); });
  return assigned.size;
}

export function setVanDriver(vanId: number, driverEmail: string | null, date: string): string | null {
  const s = readDemo();
  if (driverEmail && s.vans.some((v) => v.id !== vanId && v.active && v.driverEmail === driverEmail)) return 'That driver is already on another van. Move them off it first.';
  if (s.routes.some((r) => r.vanId === vanId && r.routeDate === date && r.status === 'started')) return 'This van has set off; change the driver after it is back.';
  updateDemo((draft) => { const van = vanOf(draft, vanId); if (van) van.driverEmail = driverEmail; });
  return null;
}

// ---------- Fleet admin ----------

export interface VanInput { id: number | null; name: string; registration: string; vehicleClass: VehicleClass; capacity: number; active: boolean }
export function saveVan(input: VanInput): void {
  updateDemo((draft, takeId) => {
    const existing = input.id === null ? undefined : vanOf(draft, input.id);
    if (existing) Object.assign(existing, { ...input, id: existing.id, driverEmail: input.active ? existing.driverEmail : null });
    else draft.vans.push({ ...input, id: takeId(), driverEmail: null });
  });
}

/** Delete a van. Refused while it is on the road; its planned routes and order assignments go with it. */
export function deleteVan(vanId: number): string | null {
  const s = readDemo();
  if (s.routes.some((r) => r.vanId === vanId && r.status === 'started')) return 'This van is on the road. Delete it when it is back.';
  updateDemo((draft) => {
    draft.vans = draft.vans.filter((v) => v.id !== vanId);
    draft.assignments = draft.assignments.filter((a) => a.vanId !== vanId);
    draft.routes = draft.routes.filter((r) => r.vanId !== vanId || r.status === 'finished');
  });
  return null;
}

/** Everything about one van for its detail page: routes newest first and today's orders. */
export function vanDetail(vanId: number): { van: Van; routes: DemoRoute[]; orders: OrderDetail[] } | null {
  const s = readDemo();
  const van = vanOf(s, vanId);
  if (!van) return null;
  return {
    van,
    routes: s.routes.filter((r) => r.vanId === vanId).sort((a, b) => b.routeDate.localeCompare(a.routeDate)),
    orders: s.orders.filter((o) => vanOfOrder(s, o.id) === vanId),
  };
}

/** Routes that start, end or stop for a break at a place. */
export const routesUsingPlace = (placeId: number): DemoRoute[] =>
  readDemo().routes.filter((r) => r.startPlaceId === placeId || r.endPlaceId === placeId || r.items.some((i) => i.type === 'break' && i.placeId === placeId));

export interface PlaceInput { id: number | null; kind: PlaceKind; label: string; lat: number; lng: number }
export function savePlace(input: PlaceInput): void {
  updateDemo((draft, takeId) => {
    const existing = input.id === null ? undefined : draft.places.find((p) => p.id === input.id);
    if (existing) Object.assign(existing, { ...input, id: existing.id });
    else draft.places.push({ ...input, id: takeId() });
  });
}

export function setOffice(placeId: number): void {
  updateDemo((draft) => {
    draft.officePlaceId = placeId;
    for (const p of draft.places) if (p.kind === 'office' && p.id !== placeId) p.kind = 'depot';
    const chosen = draft.places.find((p) => p.id === placeId);
    if (chosen) chosen.kind = 'office';
  });
}

export function deletePlace(placeId: number): string | null {
  const s = readDemo();
  if (placeId === s.officePlaceId) return 'Choose another main office before deleting this one.';
  if (s.routes.some((r) => r.startPlaceId === placeId || r.endPlaceId === placeId || r.items.some((i) => i.type === 'break' && i.placeId === placeId))) return 'A route uses this place. Change that route first.';
  updateDemo((draft) => { draft.places = draft.places.filter((p) => p.id !== placeId); });
  return null;
}

// ---------- Route plan ----------

export interface PlanView {
  route: DemoRoute; van: Van; start: SavedPlace; end: SavedPlace; items: PlanItem[];
  orders: Map<number, OrderDetail>; timeline: DayTimeline; checks: HoursCheck[]; estimatedStops: number;
  vehicleCheck: CheckState;
}

function toPlanItems(s: DemoState, route: DemoRoute): PlanItem[] {
  return route.items.flatMap((i): PlanItem[] => {
    if (i.type === 'break') return [{ type: 'break', id: i.id, kind: i.kind, minutes: i.minutes, place: placeOf(s, i.placeId) }];
    const o = orderOf(s, i.orderId);
    return o ? [{ type: 'stop', id: i.id, label: o.recipientName, point: pointOf(s, o), status: i.status }] : [];
  });
}

export function routePlan(routeId: number): PlanView | null {
  const s = readDemo();
  const route = s.routes.find((r) => r.id === routeId);
  const van = route && vanOf(s, route.vanId);
  const start = route && placeOf(s, route.startPlaceId);
  const end = route && placeOf(s, route.endPlaceId);
  if (!route || !van || !start || !end) return null;
  const items = toPlanItems(s, route);
  const timeline = buildTimeline({ start, end, departMinutes: route.departMinutes, serviceMinutes: route.serviceMinutes, items, travel: estimateTravel });
  const orders = new Map(route.items.flatMap((i) => {
    const o = i.type === 'stop' ? orderOf(s, i.orderId) : undefined;
    return o ? [[i.id, o] as const] : [];
  }));
  const estimatedStops = [...orders.values()].filter((o) => o.lat === null).length;
  return { route, van, start, end, items, orders, timeline, checks: checkDriverHours(timeline, van.vehicleClass), estimatedStops, vehicleCheck: evaluateCheck(van.vehicleClass, route.vehicleCheck) };
}

const seconds = (s: DemoState, a: Point, b: Point) => estimateTravel(a, b).seconds;

/** Shortest order for a run of stops between two fixed points, by estimated drive time. */
function orderStops(s: DemoState, from: Point, stops: { id: number; point: Point }[], to: Point): number[] {
  const nodes = [from, ...stops.map((x) => x.point), to];
  return planByCost(nodes.map((a) => nodes.map((b) => seconds(s, a, b)))).map((i) => stops[i].id);
}

/**
 * Plan (or re-plan) a van's day: its assigned ready orders in the shortest order from the office and back.
 * If the day is over 6 hours of work, a 30-minute lunch goes in half way so the plan starts legal.
 */
export function planVanRoute(vanId: number, date: string): { routeId: number } | { error: string } {
  const s = readDemo();
  const van = vanOf(s, vanId);
  if (!van) return { error: 'Van not found.' };
  const existing = s.routes.find((r) => r.vanId === vanId && r.routeDate === date);
  if (existing && existing.status !== 'planned') return { error: 'This van has already set off today.' };
  const orders = s.orders.filter((o) => o.deliveryDate === date && o.status === 'READY' && vanOfOrder(s, o.id) === vanId);
  if (!orders.length) return { error: 'Assign some ready orders to this van first.' };
  const base = office(s);
  const ordered = orderStops(s, base, orders.map((o) => ({ id: o.id, point: pointOf(s, o) })), base);
  return updateDemo((draft, takeId) => {
    let route = existing && draft.routes.find((r) => r.id === existing.id);
    if (!route) {
      route = { id: takeId(), vanId, routeDate: date, status: 'planned', departMinutes: 9 * 60, serviceMinutes: 6, startPlaceId: base.id, endPlaceId: base.id, items: [], vehicleCheck: null };
      draft.routes.push(route);
    }
    const r = route;
    r.items = ordered.map((orderId): DemoItem => ({ type: 'stop', id: takeId(), orderId, status: 'PENDING', note: '' }));
    const day = buildTimeline({ start: base, end: base, departMinutes: r.departMinutes, serviceMinutes: r.serviceMinutes, items: toPlanItems(draft, r), travel: estimateTravel });
    if (day.totals.workingMinutes > 360) {
      const half = day.entries.findIndex((e) => e.leaveMinutes - r.departMinutes > day.totals.workingMinutes / 2);
      const lunch = draft.places.find((p) => p.kind === 'lunch');
      r.items.splice(Math.max(1, half), 0, { type: 'break', id: takeId(), kind: 'lunch', minutes: 30, placeId: lunch?.id ?? null });
    }
    return { routeId: r.id };
  });
}

function editPlanned(routeId: number, change: (route: DemoRoute, takeId: () => number) => void): string | null {
  const s = readDemo();
  const route = s.routes.find((r) => r.id === routeId);
  if (!route) return 'Route not found.';
  if (route.status === 'finished') return 'This route is finished.';
  updateDemo((draft, takeId) => {
    const r = draft.routes.find((x) => x.id === routeId);
    if (r) change(r, takeId);
  });
  return null;
}

/** Completed stops stay where they are; everything else can move. */
export function reorderItems(routeId: number, itemIds: number[]): string | null {
  const route = readDemo().routes.find((r) => r.id === routeId);
  if (!route) return 'Route not found.';
  const done = new Map(route.items.map((i, index) => [i.id, i.type === 'stop' && i.status !== 'PENDING' ? index : -1]));
  if (itemIds.some((id, index) => { const fixed = done.get(id); return fixed !== undefined && fixed >= 0 && fixed !== index; })) return 'Delivered and failed stops stay where they happened.';
  return editPlanned(routeId, (r) => {
    const byId = new Map(r.items.map((i) => [i.id, i]));
    r.items = itemIds.flatMap((id) => byId.get(id) ?? []);
  });
}

export function moveItem(routeId: number, itemId: number, by: number): string | null {
  const route = readDemo().routes.find((r) => r.id === routeId);
  if (!route) return 'Route not found.';
  const ids = route.items.map((i) => i.id);
  const from = ids.indexOf(itemId);
  const to = Math.min(ids.length - 1, Math.max(0, from + by));
  if (from < 0 || from === to) return null;
  ids.splice(to, 0, ...ids.splice(from, 1));
  return reorderItems(routeId, ids);
}

export function addBreak(routeId: number, atIndex: number, kind: BreakKind, minutes: number, placeId: number | null): string | null {
  return editPlanned(routeId, (r, takeId) => {
    r.items.splice(Math.max(0, Math.min(atIndex, r.items.length)), 0, { type: 'break', id: takeId(), kind, minutes, placeId });
  });
}

export function updateBreak(routeId: number, itemId: number, change: { kind: BreakKind; minutes: number; placeId: number | null }): string | null {
  return editPlanned(routeId, (r) => {
    const item = r.items.find((i) => i.id === itemId);
    if (item?.type === 'break') Object.assign(item, change);
  });
}

export function removeItem(routeId: number, itemId: number): string | null {
  const item = readDemo().routes.find((r) => r.id === routeId)?.items.find((i) => i.id === itemId);
  if (item?.type === 'stop' && item.status !== 'PENDING') return 'Delivered and failed stops stay on the route.';
  return editPlanned(routeId, (r) => { r.items = r.items.filter((i) => i.id !== itemId); });
}

export function updateRouteSettings(routeId: number, settings: { departMinutes: number; serviceMinutes: number; startPlaceId: number; endPlaceId: number }): string | null {
  return editPlanned(routeId, (r) => Object.assign(r, settings));
}

/** Re-order the pending stops of each sub-route (between breaks and finished stops), keeping those fixed. */
export function optimiseRoute(routeId: number): string | null {
  const plan = routePlan(routeId);
  if (!plan) return 'Route not found.';
  const s = readDemo();
  const points = new Map(plan.items.map((i) => [i.id, i.type === 'stop' ? i.point : i.place]));
  const out: number[] = [];
  let run: number[] = [];
  let anchor: Point = plan.start;
  const flush = (next: Point) => {
    if (run.length) out.push(...orderStops(s, anchor, run.map((id) => ({ id, point: points.get(id) ?? anchor })), next));
    run = [];
  };
  for (const item of plan.items) {
    if (item.type === 'stop' && item.status === 'PENDING') { run.push(item.id); continue; }
    const fixed = item.type === 'stop' ? item.point : item.place ?? null;
    flush(fixed ?? anchor);
    out.push(item.id);
    if (fixed) anchor = fixed;
  }
  flush(plan.end);
  return reorderItems(routeId, out);
}

/** Record the driver's walkaround check. Saving again replaces it (re-check after a defect is fixed). */
export function saveVehicleCheck(routeId: number, results: Record<string, CheckResult>, notes: string): string | null {
  const route = readDemo().routes.find((r) => r.id === routeId);
  if (!route) return 'Route not found.';
  if (route.status !== 'planned') return 'The check is locked once the van has set off.';
  updateDemo((draft) => {
    const r = draft.routes.find((x) => x.id === routeId);
    const van = r ? vanOf(draft, r.vanId) : undefined;
    if (r) r.vehicleCheck = { completedAt: new Date().toISOString(), driverEmail: van?.driverEmail ?? null, results, notes: notes.trim().slice(0, 500) };
  });
  return null;
}

/** Setting off: needs a driver, a defect-free walkaround check and a plan that passes the hours checks. Orders go out for delivery. */
export function startRoute(routeId: number): string | null {
  const plan = routePlan(routeId);
  if (!plan) return 'Route not found.';
  if (!plan.van.driverEmail) return 'Assign a driver to this van first.';
  if (plan.vehicleCheck.state !== 'passed') return 'Finish the vehicle check with no defects first.';
  const blocking = blockingChecks(plan.checks);
  if (blocking.length) return `Fix the drivers' hours first: ${blocking.map((c) => c.title).join('; ')}.`;
  updateDemo((draft) => {
    const r = draft.routes.find((x) => x.id === routeId);
    if (!r) return;
    r.status = 'started';
    for (const i of r.items) {
      const o = i.type === 'stop' ? orderOf(draft, i.orderId) : undefined;
      if (o && canTransition(o.status, 'OUT_FOR_DELIVERY')) o.status = 'OUT_FOR_DELIVERY';
    }
  });
  return null;
}

export function completeStop(routeId: number, itemId: number, result: 'DELIVERED' | 'FAILED', note: string): string | null {
  const route = readDemo().routes.find((r) => r.id === routeId);
  if (route?.status !== 'started') return 'Start the route before marking stops.';
  updateDemo((draft) => {
    const r = draft.routes.find((x) => x.id === routeId);
    const stop = r?.items.find((i) => i.id === itemId);
    if (!r || stop?.type !== 'stop' || stop.status !== 'PENDING') return;
    stop.status = result;
    stop.note = note;
    const o = orderOf(draft, stop.orderId);
    if (o && canTransition(o.status, result)) o.status = result;
    if (r.items.every((i) => i.type !== 'stop' || i.status !== 'PENDING')) r.status = 'finished';
  });
  return null;
}

export function deleteRoute(routeId: number): string | null {
  const route = readDemo().routes.find((r) => r.id === routeId);
  if (route?.status !== 'planned') return 'Only a route that has not set off can be removed.';
  updateDemo((draft) => { draft.routes = draft.routes.filter((r) => r.id !== routeId); });
  return null;
}
