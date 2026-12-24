import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { deleteOrders, getOrder, insertOrders, listOrders, markDateReady, updateOrder, updateOrderStatus } from '~/data/Order/order-dal';
import { getVariantPrices } from '~/data/Catalog/catalog-dal';
import { listRoutes } from '~/data/Route/route-dal';
import { parseOrdersCsv } from '~/domain/order/csv-orders';
import { buildManualOrder, buildOrderEdit, canDeleteOrder, manualOrderSchema, orderEditSchema } from '~/domain/order/manual-order';
import { summariseDay } from '~/domain/order/order-dashboard';
import { ORDER_STATUSES } from '~/domain/order/order-status';
import { requireStaff } from '~/services/auth/current-staff';
import { getServerEnvironment } from '~/services/environment/server-environment';
import { notifyCustomer } from '~/services/notifications/notify-customer';
import { addDaysIso, londonNow } from '~/utilities/london-now';

export const fetchOrders = createServerFn({ method: 'GET' })
  .validator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), status: z.enum(ORDER_STATUSES).optional() }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    return listOrders(getServerEnvironment().DB, data);
  });

export const fetchOrder = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.number().int() }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    return getOrder(getServerEnvironment().DB, data.id);
  });

export const changeOrderStatus = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int(), from: z.enum(ORDER_STATUSES), to: z.enum(ORDER_STATUSES) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const env = getServerEnvironment();
    const moved = await updateOrderStatus(env.DB, data.id, data.from, data.to);
    if (moved) {
      const order = await getOrder(env.DB, data.id);
      if (order) await notifyCustomer(env, order, data.to);
    }
    return { moved };
  });

const importInput = z.object({ csv: z.string().max(1_000_000), commit: z.boolean() });

/** Preview (commit=false) parses and reports; commit=true inserts the valid rows. Bad rows are never inserted. */
export const importOrdersCsv = createServerFn({ method: 'POST' })
  .validator(importInput)
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const preview = parseOrdersCsv(data.csv);
    const created = data.commit ? await insertOrders(getServerEnvironment().DB, 'csv', preview.orders) : 0;
    return { total: preview.orders.length, created, errors: preview.errors, sample: preview.orders.slice(0, 5) };
  });

export const readyDate = createServerFn({ method: 'POST' })
  .validator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    return { moved: await markDateReady(getServerEnvironment().DB, data.date) };
  });

/** Admin home: today and tomorrow at a glance, plus failed deliveries that still need a decision. */
export const fetchDashboard = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  const db = getServerEnvironment().DB;
  const today = londonNow().date;
  const tomorrow = addDaysIso(today, 1);
  const [todayOrders, tomorrowOrders, failed, routes] = await Promise.all([
    listOrders(db, { date: today }),
    listOrders(db, { date: tomorrow }),
    listOrders(db, { status: 'FAILED' }),
    listRoutes(db, null, today),
  ]);
  return { today: summariseDay(todayOrders, today), tomorrow: summariseDay(tomorrowOrders, tomorrow), routesToday: routes.length, failed };
});

/** Staff-entered order (phone, walk-in). Priced from the catalogue; starts PAID like an imported one. */
export const createOrder = createServerFn({ method: 'POST' })
  .validator(manualOrderSchema)
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const db = getServerEnvironment().DB;
    const reference = `MAN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const built = buildManualOrder(data, await getVariantPrices(db, data.lines.map((l) => l.variantId)), reference, londonNow());
    if ('error' in built) return { reference: null, error: built.error };
    await insertOrders(db, 'manual', [built.order]);
    return { reference, error: null };
  });

export const editOrder = createServerFn({ method: 'POST' })
  .validator(orderEditSchema)
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const db = getServerEnvironment().DB;
    const current = await getOrder(db, data.id);
    if (!current) return { error: 'This order no longer exists.' };
    const prices = await getVariantPrices(db, (data.lines ?? []).map((l) => l.variantId));
    const built = buildOrderEdit(data, current, prices, londonNow());
    if ('error' in built) return { error: built.error };
    return (await updateOrder(db, data.id, built.changes)) ? { error: null } : { error: 'This order changed status while you were editing. Reload and try again.' };
  });

export const removeOrder = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int() }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const db = getServerEnvironment().DB;
    const order = await getOrder(db, data.id);
    if (order && !canDeleteOrder(order.status)) return { error: 'This order is on the road. Finish the delivery first.' };
    await deleteOrders(db, { id: data.id });
    return { error: null };
  });
