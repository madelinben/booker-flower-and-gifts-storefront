import { describe, expect, it } from 'vitest';
import { buildDemoSeed } from '~/demo/demo-seed';
import { buildManualOrder, manualOrderSchema } from '~/domain/order/manual-order';
import { sweepAssign } from '~/domain/route/assign-vans';
import { buildTimeline, clockLabel, durationLabel, type PlanItem } from '~/domain/route/day-plan';
import { blockingChecks, checkDriverHours } from '~/domain/route/driver-hours';
import { planByCost, planRoute } from '~/domain/route/route-planner';
import { estimateTravel } from '~/domain/route/travel-estimate';
import { appleMapsDirections, geoUri, googleMapsDirections, wazeTo } from '~/utilities/map-links';

const office = { lat: 53.38, lng: -2.91, label: 'Office' };
const stop = (id: number, lng: number): PlanItem => ({ type: 'stop', id, label: `Stop ${id}`, point: { lat: 53.4, lng }, status: 'PENDING' });
/** Fixed 30-minute hops make the arithmetic easy to check. */
const halfHour = () => ({ seconds: 1800, metres: 10_000 });

describe('route order', () => {
  it('follows the cheapest order in a cost matrix and keeps start and end fixed', () => {
    // nodes: 0 start, 1..3 stops, 4 end. Cheap chain 0→3→1→2→4.
    const big = 100;
    const cost = [
      [0, big, big, 1, big],
      [big, 0, 1, 1, big],
      [big, 1, 0, big, 1],
      [1, 1, big, 0, big],
      [big, big, 1, big, 0],
    ];
    expect(planByCost(cost)).toEqual([2, 0, 1]);
  });
  it('plans every stop exactly once', () => {
    const order = planRoute(office, [{ lat: 53.41, lng: -2.95 }, { lat: 53.37, lng: -2.88 }, { lat: 53.42, lng: -2.9 }], office);
    expect([...order].sort()).toEqual([0, 1, 2]);
  });
  it('estimates longer drives for longer distances', () => {
    expect(estimateTravel(office, { lat: 53.45, lng: -2.91 }).seconds).toBeGreaterThan(estimateTravel(office, { lat: 53.39, lng: -2.91 }).seconds);
  });
});

describe('day timeline', () => {
  const items: PlanItem[] = [stop(1, -2.9), { type: 'break', id: 9, kind: 'lunch', minutes: 30, place: null }, stop(2, -2.8)];
  const day = buildTimeline({ start: office, end: office, departMinutes: 9 * 60, serviceMinutes: 10, items, travel: halfHour });
  it('splits the day into sub-routes at each break', () => {
    expect(day.subRoutes).toHaveLength(2);
    expect(day.subRoutes[0].stops.map((s) => s.id)).toEqual([1]);
    expect(day.subRoutes[1].stops.map((s) => s.id)).toEqual([2]);
  });
  it('adds up driving, work and breaks', () => {
    // drive 30 + stop 10 + lunch 30 (no drive: on the road) + drive 30 + stop 10 + drive home 30
    expect(day.totals.drivingMinutes).toBe(90);
    expect(day.totals.workingMinutes).toBe(110);
    expect(day.totals.breakMinutes).toBe(30);
    expect(day.finishMinutes).toBe(9 * 60 + 140);
  });
  it('formats clock times and durations', () => {
    expect(clockLabel(9 * 60 + 5)).toBe('09:05');
    expect(durationLabel(135)).toBe('2h 15m');
  });
});

describe('drivers’ hours guardrails', () => {
  const longDay = (breaks: boolean) => {
    const items: PlanItem[] = [];
    for (let i = 1; i <= 14; i++) {
      items.push(stop(i, -2.9 + i / 100));
      if (breaks && i === 7) items.push({ type: 'break', id: 100, kind: 'lunch', minutes: 45, place: null });
    }
    return buildTimeline({ start: office, end: office, departMinutes: 7 * 60, serviceMinutes: 10, items, travel: halfHour });
  };
  it('blocks a light van working over 6 hours with no break (WTR 1998)', () => {
    const errors = blockingChecks(checkDriverHours(longDay(false), 'light')).map((c) => c.id);
    expect(errors).toContain('wtr-20min');
  });
  it('accepts the same day with a mid-day break', () => {
    expect(blockingChecks(checkDriverHours(longDay(true), 'light')).map((c) => c.id)).not.toContain('wtr-20min');
  });
  it('blocks a heavy van driving 4h30 without a 45-minute break (assimilated rules)', () => {
    expect(blockingChecks(checkDriverHours(longDay(false), 'heavy')).map((c) => c.id)).toContain('eu-4h30');
  });
  it('every check cites a GOV.UK or legislation.gov.uk source', () => {
    for (const c of [...checkDriverHours(longDay(true), 'light'), ...checkDriverHours(longDay(true), 'heavy')]) {
      expect(c.source.url).toMatch(/^https:\/\/www\.(gov|legislation\.gov)\.uk\//);
    }
  });
});

describe('van assignment', () => {
  it('fills vans up to capacity and reports what will not fit', () => {
    const orders = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, point: { lat: 53.4, lng: -2.95 + i / 50 } }));
    const { assigned, unassigned } = sweepAssign(office, orders, [{ id: 1, capacity: 2 }, { id: 2, capacity: 2 }]);
    expect(assigned.size).toBe(4);
    expect(unassigned).toHaveLength(1);
    expect([...assigned.values()].filter((v) => v === 1)).toHaveLength(2);
  });
});

describe('map app links', () => {
  const a = { lat: 53.38, lng: -2.91 };
  const stops = Array.from({ length: 11 }, (_, i) => ({ lat: 53.4, lng: -2.9 + i / 100 }));
  it('caps Google Maps at nine waypoints and says so', () => {
    const { url, truncated } = googleMapsDirections(a, stops, a);
    expect(truncated).toBe(true);
    expect(new URL(url).searchParams.get('waypoints')?.split('|')).toHaveLength(9);
  });
  it('builds Apple Maps, Waze and geo links', () => {
    expect(new URL(appleMapsDirections(a, stops.slice(0, 2), a)).searchParams.getAll('waypoint')).toHaveLength(2);
    expect(wazeTo(a)).toContain('ll=53.38%2C-2.91');
    expect(wazeTo({ lat: 53.4149, lng: -2.8777999999999997 })).toContain('ll=53.4149%2C-2.8778');
    expect(geoUri(a, 'Home & away')).toBe('geo:53.38,-2.91?q=53.38%2C-2.91(Home%20%26%20away)');
  });
});

describe('manual order', () => {
  const prices = new Map([[1, { productName: 'Wand-wood bouquet', label: 'Large', pricePence: 4500 }]]);
  const now = { date: '2026-12-21', hour: 9, weekday: 1 };
  const input = manualOrderSchema.parse({
    customerEmail: 'luna@quibbler.test', recipientName: 'Xeno', addressLine1: '1 Rook Lane', postcode: 'L18 1AA',
    deliveryDate: '2026-12-22', slot: 'standard', lines: [{ variantId: 1, quantity: 2 }],
  });
  it('prices from the catalogue and adds the slot fee', () => {
    const res = buildManualOrder(input, prices, 'MAN-1', now);
    expect('order' in res && res.order.totalPence).toBe(2 * 4500 + 750);
  });
  it('refuses postcodes outside the delivery area and missing products', () => {
    expect(buildManualOrder({ ...input, postcode: 'CH1 1AA' }, prices, 'MAN-2', now)).toHaveProperty('error');
    expect(buildManualOrder({ ...input, lines: [{ variantId: 7, quantity: 1 }] }, prices, 'MAN-3', now)).toHaveProperty('error');
  });
});

describe('demo data covers every feature', () => {
  const s = buildDemoSeed('2026-12-21');
  it('has the fleet cases the planner needs', () => {
    expect(s.vans.some((v) => v.vehicleClass === 'heavy')).toBe(true);
    expect(s.vans.some((v) => !v.active)).toBe(true);
    expect(s.vans.some((v) => v.active && !v.driverEmail)).toBe(true);
    expect(s.places.some((p) => p.kind === 'lunch')).toBe(true);
  });
  it('has a started route split by lunch, a planned route, and unassigned ready orders', () => {
    expect(s.routes.some((r) => r.status === 'started' && r.items.some((i) => i.type === 'break' && i.kind === 'lunch'))).toBe(true);
    expect(s.routes.some((r) => r.status === 'planned')).toBe(true);
    const onVans = new Set(s.assignments.map((a) => a.orderId));
    expect(s.orders.filter((o) => o.deliveryDate === '2026-12-21' && o.status === 'READY' && !onVans.has(o.id)).length).toBeGreaterThan(0);
  });
  it('has repeat customers, manual orders and an unpublished product', () => {
    const counts = new Map<string, number>();
    for (const o of s.orders) counts.set(o.customerEmail, (counts.get(o.customerEmail) ?? 0) + 1);
    expect([...counts.values()].some((n) => n > 1)).toBe(true);
    expect(s.orders.some((o) => o.source === 'manual')).toBe(true);
    expect(s.products.some((p) => !p.published)).toBe(true);
  });
});
