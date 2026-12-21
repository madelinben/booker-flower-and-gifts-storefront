import { planRoute, splitEvenly, type Point, type RouteItem } from '~/domain/route/route-planner';

export interface PlannableStop { id: number; status: 'PENDING' | 'DELIVERED' | 'FAILED'; lat: number | null; lng: number | null }

/**
 * Re-plan a route in progress: completed stops stay first in their current order; located pending stops are
 * re-ordered from the last completed stop (or the start) to the end, then cut into `sections` consecutive sections.
 */
export function replanLayout(start: Point, end: Point, stops: PlannableStop[], sections: number): RouteItem[] {
  const done = stops.filter((s) => s.status !== 'PENDING');
  const pending = stops.filter((s) => s.status === 'PENDING' && s.lat !== null && s.lng !== null);
  const last = done[done.length - 1];
  const from = last ? { lat: last.lat ?? start.lat, lng: last.lng ?? start.lng } : start;
  const order = planRoute(from, pending.map((s) => ({ lat: s.lat!, lng: s.lng! })), end).map((i) => pending[i]);
  const items: RouteItem[] = done.map((s) => ({ type: 'stop', id: s.id }));
  splitEvenly(order, sections).forEach((chunk, i) => {
    if (i > 0) items.push({ type: 'break' });
    chunk.forEach((s) => items.push({ type: 'stop', id: s.id }));
  });
  return items;
}
