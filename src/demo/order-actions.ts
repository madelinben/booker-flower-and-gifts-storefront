import type { OrderDetail, OrderSummary } from '~/data/Order/order-dal';
import type { CsvOrder } from '~/domain/order/csv-orders';
import { parseOrdersCsv } from '~/domain/order/csv-orders';
import { buildManualOrder, manualOrderSchema, type ManualOrderInput } from '~/domain/order/manual-order';
import { summariseDay } from '~/domain/order/order-dashboard';
import type { OrderSource, OrderStatus } from '~/domain/order/order-status';
import { canTransition } from '~/domain/order/order-transitions';
import { readDemo, updateDemo } from '~/demo/demo-store';
import { addDaysIso, londonNow } from '~/utilities/london-now';

/** Demo build replacement for `~/data/Order/order-actions` (same exports). No emails are sent. */
export function toSummary(detail: OrderDetail): OrderSummary {
  const { lines, ...order } = detail;
  void lines;
  return order;
}

export function listDemoOrders(filter: { date?: string; status?: OrderStatus }): OrderSummary[] {
  return readDemo().orders
    .filter((o) => (!filter.date || o.deliveryDate === filter.date) && (!filter.status || o.status === filter.status))
    .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate) || b.id - a.id)
    .map(toSummary);
}

/** Shared by checkout and CSV import: new orders start PAID, without coordinates until the van is loaded. */
export function addDemoOrders(source: OrderSource, orders: CsvOrder[]): number {
  return updateDemo((state, takeId) => {
    const fresh = orders.filter((o) => !state.orders.some((x) => x.source === source && x.externalRef === o.externalRef));
    const now = new Date().toISOString();
    for (const o of fresh) {
      state.orders.push({
        id: takeId(), source, status: 'PAID', lat: null, lng: null, createdAt: now, ...o,
        lines: o.lines.map((l) => ({ ...l, variant: '' })),
      });
    }
    return fresh.length;
  });
}

export const fetchOrders = async ({ data }: { data: { date?: string; status?: OrderStatus } }) => listDemoOrders(data);

export const fetchOrder = async ({ data }: { data: { id: number } }): Promise<OrderDetail | null> => readDemo().orders.find((o) => o.id === data.id) ?? null;

export function moveDemoOrder(id: number, from: OrderStatus, to: OrderStatus): boolean {
  return updateDemo((state) => {
    const order = state.orders.find((o) => o.id === id);
    if (!order || order.status !== from || !canTransition(from, to)) return false;
    order.status = to;
    return true;
  });
}

export const changeOrderStatus = async ({ data }: { data: { id: number; from: OrderStatus; to: OrderStatus } }) => ({ moved: moveDemoOrder(data.id, data.from, data.to) });

export const importOrdersCsv = async ({ data }: { data: { csv: string; commit: boolean } }) => {
  const preview = parseOrdersCsv(data.csv);
  const created = data.commit ? addDemoOrders('csv', preview.orders) : 0;
  return { total: preview.orders.length, created, errors: preview.errors, sample: preview.orders.slice(0, 5) };
};

export const readyDate = async ({ data }: { data: { date: string } }) => ({
  moved: updateDemo((state) => {
    const due = state.orders.filter((o) => o.deliveryDate === data.date && (o.status === 'PAID' || o.status === 'PREPARING'));
    for (const o of due) o.status = 'READY';
    return due.length;
  }),
});

export const fetchDashboard = async () => {
  const today = londonNow().date;
  const tomorrow = addDaysIso(today, 1);
  const state = readDemo();
  return {
    today: summariseDay(state.orders, today),
    tomorrow: summariseDay(state.orders, tomorrow),
    routesToday: state.routes.filter((r) => r.routeDate === today).length,
    failed: listDemoOrders({ status: 'FAILED' }),
  };
};

export const createOrder = async ({ data }: { data: ManualOrderInput }) => {
  const parsed = manualOrderSchema.safeParse(data);
  if (!parsed.success) return { reference: null, error: 'Please check the order details.' };
  const prices = new Map(readDemo().products.filter((p) => p.published).flatMap((p) => p.variants.map((v) => [v.id, { productName: p.name, label: v.label, pricePence: v.pricePence }] as const)));
  const reference = `TEST-MAN-${updateDemo((_, takeId) => takeId())}`;
  const built = buildManualOrder(parsed.data, prices, reference, londonNow());
  if ('error' in built) return { reference: null, error: built.error };
  addDemoOrders('manual', [built.order]);
  return { reference, error: null };
};
