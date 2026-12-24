import type { Point } from '~/domain/route/route-planner';

export interface AssignableOrder { id: number; point: Point }
export interface AssignableVan { id: number; capacity: number }

/**
 * Split a day's orders between vans with the sweep method: sort stops by compass bearing from the office and
 * cut the circle into consecutive slices, so each van gets one neighbourhood. Slices respect each van's capacity.
 * Orders that do not fit any van are left out (returned as unassigned).
 */
export function sweepAssign(office: Point, orders: AssignableOrder[], vans: AssignableVan[]): { assigned: Map<number, number>; unassigned: number[] } {
  const bearing = (p: Point) => Math.atan2(p.lng - office.lng, p.lat - office.lat);
  const sorted = [...orders].sort((a, b) => bearing(a.point) - bearing(b.point));
  const assigned = new Map<number, number>();
  const total = Math.min(sorted.length, vans.reduce((t, v) => t + v.capacity, 0));
  let cursor = 0;
  vans.forEach((van, i) => {
    const remainingVans = vans.length - i;
    const fair = Math.ceil((total - cursor) / remainingVans);
    const take = Math.min(van.capacity, fair);
    for (const o of sorted.slice(cursor, cursor + take)) assigned.set(o.id, van.id);
    cursor += take;
  });
  return { assigned, unassigned: sorted.slice(cursor).map((o) => o.id) };
}
