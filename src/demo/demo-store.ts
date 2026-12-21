import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { buildDemoSeed, PLACE_KINDS, ROUTE_STATUSES, type DemoState } from '~/demo/demo-seed';
import { DELIVERY_SLOTS } from '~/domain/delivery/delivery-rules';
import { ORDER_SOURCES, ORDER_STATUSES } from '~/domain/order/order-status';
import { BREAK_KINDS } from '~/domain/route/day-plan';
import { VEHICLE_CLASSES } from '~/domain/route/driver-hours';
import { CHECK_RESULTS } from '~/domain/route/vehicle-check';
import { londonNow } from '~/utilities/london-now';

const KEY = 'booker-demo-v2';

const stopStatus = z.enum(['PENDING', 'DELIVERED', 'FAILED']);
const stateSchema = z.object({
  version: z.literal(2),
  seededOn: z.string(),
  nextId: z.number().int(),
  officePlaceId: z.number().int(),
  places: z.array(z.object({ id: z.number(), kind: z.enum(PLACE_KINDS), label: z.string(), lat: z.number(), lng: z.number() })),
  categories: z.array(z.object({ slug: z.string(), name: z.string(), kind: z.enum(['type', 'occasion']) })),
  products: z.array(z.object({
    slug: z.string(), name: z.string(), description: z.string(), categorySlug: z.string(), imageUrl: z.string().nullable(), published: z.boolean(), fromPence: z.number(),
    variants: z.array(z.object({ id: z.number(), label: z.string(), pricePence: z.number() })),
  })),
  orders: z.array(z.object({
    id: z.number(), source: z.enum(ORDER_SOURCES), externalRef: z.string(), status: z.enum(ORDER_STATUSES), customerEmail: z.string(), recipientName: z.string(),
    recipientPhone: z.string(), addressLine1: z.string(), addressLine2: z.string(), city: z.string(), postcode: z.string(), lat: z.number().nullable(), lng: z.number().nullable(),
    deliveryDate: z.string(), slot: z.enum(DELIVERY_SLOTS), giftMessage: z.string(), totalPence: z.number(), createdAt: z.string(),
    lines: z.array(z.object({ productName: z.string(), variant: z.string(), quantity: z.number(), unitPricePence: z.number() })),
  })),
  vans: z.array(z.object({ id: z.number(), name: z.string(), registration: z.string(), vehicleClass: z.enum(VEHICLE_CLASSES), capacity: z.number(), driverEmail: z.string().nullable(), active: z.boolean() })),
  assignments: z.array(z.object({ orderId: z.number(), vanId: z.number() })),
  routes: z.array(z.object({
    id: z.number(), vanId: z.number(), routeDate: z.string(), status: z.enum(ROUTE_STATUSES), departMinutes: z.number(), serviceMinutes: z.number(),
    startPlaceId: z.number(), endPlaceId: z.number(),
    items: z.array(z.discriminatedUnion('type', [
      z.object({ type: z.literal('stop'), id: z.number(), orderId: z.number(), status: stopStatus, note: z.string() }),
      z.object({ type: z.literal('break'), id: z.number(), kind: z.enum(BREAK_KINDS), minutes: z.number(), placeId: z.number().nullable() }),
    ])),
    vehicleCheck: z.object({ completedAt: z.string(), driverEmail: z.string().nullable(), results: z.record(z.string(), z.enum(CHECK_RESULTS)), notes: z.string() }).nullable().default(null),
  })),
  staff: z.array(z.object({ email: z.string(), role: z.enum(['admin', 'driver']), active: z.boolean() })),
});

let memory: DemoState | null = null;
let revision = 0;
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

/**
 * The demo's whole "database", kept in this browser only. It is reseeded each new day so today's
 * test orders always exist; anything a visitor changes lasts until then or until they reset.
 */
export function readDemo(): DemoState {
  const today = londonNow().date;
  if (memory && memory.seededOn === today) return memory;
  const raw = storage()?.getItem(KEY);
  let saved: DemoState | null = null;
  if (raw) {
    try {
      const parsed = stateSchema.safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data.seededOn === today) saved = parsed.data;
    } catch { saved = null; }
  }
  memory = saved ?? buildDemoSeed(today);
  return memory;
}

/** Apply a change and persist it. `change` mutates the draft; ids come from `takeId`. Subscribers re-render. */
export function updateDemo<T>(change: (state: DemoState, takeId: () => number) => T): T {
  const state = readDemo();
  const result = change(state, () => state.nextId++);
  storage()?.setItem(KEY, JSON.stringify(state));
  revision++;
  listeners.forEach((l) => l());
  return result;
}

export function resetDemo(): void {
  storage()?.removeItem(KEY);
  memory = null;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Re-render when the demo data changes; read it with `readDemo()` or the helpers in `demo/fleet.ts`. */
export function useDemoRevision(): number {
  return useSyncExternalStore(subscribe, () => revision, () => 0);
}
