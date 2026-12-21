import type { OrderDetail, OrderSummary } from '~/data/Order/order-dal';
import type { CsvOrder } from '~/domain/order/csv-orders';
import { parseOrdersCsv } from '~/domain/order/csv-orders';
import { buildManualOrder, buildOrderEdit, canDeleteOrder, manualOrderSchema, orderEditSchema, type ManualOrderInput, type OrderEditInput } from '~/domain/order/manual-order';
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

export function listDemoOrders(filter: { date?: string; status?: OrderStatus; customerEmail?: string }): OrderSummary[] {
  return readDemo().orders
    .filter((o) => (!filter.date || o.deliveryDate === filter.date) && (!filter.status || o.status === filter.status) && (!filter.customerEmail || o.customerEmail === filter.customerEmail))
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

const catalogue = () => new Map(readDemo().products.filter((p) => p.published).flatMap((p) => p.variants.map((v) => [v.id, { productName: p.name, label: v.label, pricePence: v.pricePence }] as const)));

export const createOrder = async ({ data }: { data: ManualOrderInput }) => {
  const parsed = manualOrderSchema.safeParse(data);
  if (!parsed.success) return { reference: null, error: 'Please check the order details.' };
  const prices = catalogue();
  const reference = `TEST-MAN-${updateDemo((_, takeId) => takeId())}`;
  const built = buildManualOrder(parsed.data, prices, reference, londonNow());
  if ('error' in built) return { reference: null, error: built.error };
  addDemoOrders('manual', [built.order]);
  return { reference, error: null };
};

export const editOrder = async ({ data }: { data: OrderEditInput }) => {
  const parsed = orderEditSchema.safeParse(data);
  if (!parsed.success) return { error: 'Please check the order details.' };
  const current = readDemo().orders.find((o) => o.id === parsed.data.id);
  if (!current) return { error: 'This order no longer exists.' };
  const built = buildOrderEdit(parsed.data, current, catalogue(), londonNow());
  if ('error' in built) return { error: built.error };
  const { clearLocation, lines, ...fields } = built.changes;
  updateDemo((state) => {
    const o = state.orders.find((x) => x.id === parsed.data.id);
    if (!o) return;
    Object.assign(o, fields, { lines: lines.map((l) => ({ ...l, variant: '' })) });
    if (clearLocation) { o.lat = null; o.lng = null; }
  });
  return { error: null };
};

/** Delete orders (one, or all of a customer's) with their van assignments and planned stops; orders on the road stay. */
export function deleteDemoOrders(match: (o: OrderDetail) => boolean): number {
  return updateDemo((state) => {
    const gone = new Set(state.orders.filter((o) => match(o) && canDeleteOrder(o.status)).map((o) => o.id));
    state.orders = state.orders.filter((o) => !gone.has(o.id));
    state.assignments = state.assignments.filter((a) => !gone.has(a.orderId));
    for (const r of state.routes) r.items = r.items.filter((i) => i.type !== 'stop' || !gone.has(i.orderId));
    return gone.size;
  });
}

export const removeOrder = async ({ data }: { data: { id: number } }) => {
  const order = readDemo().orders.find((o) => o.id === data.id);
  if (order && !canDeleteOrder(order.status)) return { error: 'This order is on the road. Finish the delivery first.' };
  deleteDemoOrders((o) => o.id === data.id);
  return { error: null };
};
