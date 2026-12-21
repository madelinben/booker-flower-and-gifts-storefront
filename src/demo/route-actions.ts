import type { RouteDetail, RouteSummary, Stop } from '~/data/Route/route-dal';
import { DEMO_DEPOT, demoLocate } from '~/demo/demo-seed';
import { listDemoOrders, moveDemoOrder } from '~/demo/order-actions';
import { readDemo, updateDemo } from '~/demo/demo-store';
import { liverpoolDistrict } from '~/domain/delivery/delivery-rules';
import { replanLayout } from '~/domain/route/replan-route';
import { assignSections, planRoute, type RouteItem } from '~/domain/route/route-planner';

/** Demo build replacement for `~/data/Route/route-actions` (same exports). Addresses are placed by district instead of Google Geocoding. */
type Place = { label: string; lat: number; lng: number };

export const fetchLoadableOrders = async ({ data }: { data: { date: string } }) => listDemoOrders({ date: data.date, status: 'READY' });

export const fetchMyRoutes = async (): Promise<RouteSummary[]> => readDemo().routes.map((r) => r.summary).sort((a, b) => b.id - a.id);

export const fetchDepot = async () => DEMO_DEPOT;

export const startRoute = async ({ data }: { data: { date: string; orderIds: number[]; start: Place; end: Place } }) => {
  const state = readDemo();
  const orders = data.orderIds.map((id) => state.orders.find((o) => o.id === id)).filter((o) => o && o.status === 'READY' && o.deliveryDate === data.date);
  if (orders.length !== data.orderIds.length) return { error: 'Some orders are no longer ready for this date. Refresh and try again.' } as const;
  const located = orders.flatMap((o) => {
    if (!o) return [];
    const point = o.lat !== null && o.lng !== null ? { lat: o.lat, lng: o.lng } : demoLocate(liverpoolDistrict(o.postcode), o.externalRef);
    return point ? [{ id: o.id, ...point }] : [];
  });
  if (located.length !== orders.length) return { error: 'Could not place every address. Check the postcodes in admin.' } as const;
  const order = planRoute(data.start, located, data.end);
  const routeId = updateDemo((draft, takeId) => {
    for (const l of located) {
      const target = draft.orders.find((o) => o.id === l.id);
      if (target) { target.lat = l.lat; target.lng = l.lng; }
    }
    const id = takeId();
    draft.routes.push({
      summary: { id, driverEmail: 'headteacher@hogwarts.test', routeDate: data.date, startLabel: data.start.label, startLat: data.start.lat, startLng: data.start.lng, endLabel: data.end.label, endLat: data.end.lat, endLng: data.end.lng },
      stops: order.map((index, position) => ({ id: takeId(), orderId: located[index].id, section: 1, position, status: 'PENDING', note: '' })),
    });
    return id;
  });
  for (const l of located) moveDemoOrder(l.id, 'READY', 'OUT_FOR_DELIVERY');
  return { routeId } as const;
};

function routeDetail(id: number): RouteDetail {
  const state = readDemo();
  const route = state.routes.find((r) => r.summary.id === id);
  if (!route) throw new Error('Route not found');
  const stops: Stop[] = route.stops.flatMap((s) => {
    const o = state.orders.find((x) => x.id === s.orderId);
    return o ? [{
      ...s, photoKey: null, recipientName: o.recipientName, recipientPhone: o.recipientPhone, addressLine1: o.addressLine1, addressLine2: o.addressLine2,
      postcode: o.postcode, giftMessage: o.giftMessage, lat: o.lat, lng: o.lng, externalRef: o.externalRef,
    }] : [];
  }).sort((a, b) => a.section - b.section || a.position - b.position);
  return { ...route.summary, stops };
}

function saveItems(routeId: number, items: RouteItem[]) {
  const layout = assignSections(items);
  updateDemo((state) => {
    const route = state.routes.find((r) => r.summary.id === routeId);
    for (const l of layout) {
      const stop = route?.stops.find((s) => s.id === l.id);
      if (stop) { stop.section = l.section; stop.position = l.position; }
    }
  });
}

export const fetchRoute = async ({ data }: { data: { id: number } }) => routeDetail(data.id);

export const saveRouteLayout = async ({ data }: { data: { routeId: number; items: RouteItem[] } }) => {
  saveItems(data.routeId, data.items);
  return { ok: true };
};

export const optimiseRoute = async ({ data }: { data: { routeId: number; sections: number } }) => {
  const route = routeDetail(data.routeId);
  saveItems(data.routeId, replanLayout({ lat: route.startLat, lng: route.startLng }, { lat: route.endLat, lng: route.endLng }, route.stops, data.sections));
  return { ok: true };
};

export const finishStop = async ({ data }: { data: { stopId: number; result: 'DELIVERED' | 'FAILED'; note: string } }) => {
  const orderId = updateDemo((state) => {
    const stop = state.routes.flatMap((r) => r.stops).find((s) => s.id === data.stopId);
    if (!stop || stop.status !== 'PENDING') return null;
    stop.status = data.result;
    stop.note = data.note;
    return stop.orderId;
  });
  if (orderId === null) return { ok: false } as const;
  moveDemoOrder(orderId, 'OUT_FOR_DELIVERY', data.result);
  return { ok: true } as const;
};
