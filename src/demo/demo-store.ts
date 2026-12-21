import { z } from 'zod';
import { buildDemoSeed, type DemoState } from '~/demo/demo-seed';
import { DELIVERY_SLOTS } from '~/domain/delivery/delivery-rules';
import { ORDER_STATUSES } from '~/domain/order/order-status';
import { londonNow } from '~/utilities/london-now';

const KEY = 'booker-demo-v1';

const point = { lat: z.number().nullable(), lng: z.number().nullable() };
const stateSchema = z.object({
  version: z.literal(1),
  seededOn: z.string(),
  nextId: z.number().int(),
  categories: z.array(z.object({ slug: z.string(), name: z.string(), kind: z.enum(['type', 'occasion']) })),
  products: z.array(z.object({
    slug: z.string(), name: z.string(), description: z.string(), categorySlug: z.string(), imageUrl: z.string().nullable(), published: z.boolean(), fromPence: z.number(),
    variants: z.array(z.object({ id: z.number(), label: z.string(), pricePence: z.number() })),
  })),
  orders: z.array(z.object({
    id: z.number(), source: z.enum(['stripe', 'csv']), externalRef: z.string(), status: z.enum(ORDER_STATUSES), customerEmail: z.string(), recipientName: z.string(),
    recipientPhone: z.string(), addressLine1: z.string(), addressLine2: z.string(), city: z.string(), postcode: z.string(), ...point,
    deliveryDate: z.string(), slot: z.enum(DELIVERY_SLOTS), giftMessage: z.string(), totalPence: z.number(), createdAt: z.string(),
    lines: z.array(z.object({ productName: z.string(), variant: z.string(), quantity: z.number(), unitPricePence: z.number() })),
  })),
  routes: z.array(z.object({
    summary: z.object({ id: z.number(), driverEmail: z.string(), routeDate: z.string(), startLabel: z.string(), startLat: z.number(), startLng: z.number(), endLabel: z.string(), endLat: z.number(), endLng: z.number() }),
    stops: z.array(z.object({ id: z.number(), orderId: z.number(), section: z.number(), position: z.number(), status: z.enum(['PENDING', 'DELIVERED', 'FAILED']), note: z.string() })),
  })),
  staff: z.array(z.object({ email: z.string(), role: z.enum(['admin', 'driver']), active: z.boolean() })),
});

let memory: DemoState | null = null;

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

/** Apply a change and persist it. `change` mutates the draft; ids come from `takeId`. */
export function updateDemo<T>(change: (state: DemoState, takeId: () => number) => T): T {
  const state = readDemo();
  const result = change(state, () => state.nextId++);
  storage()?.setItem(KEY, JSON.stringify(state));
  return result;
}

export function resetDemo(): void {
  storage()?.removeItem(KEY);
  memory = null;
}
