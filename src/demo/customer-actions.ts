import type { CustomerSummary } from '~/data/Customer/customer-dal';
import { deleteDemoOrders, listDemoOrders } from '~/demo/order-actions';
import { readDemo, updateDemo } from '~/demo/demo-store';

/** Demo build replacement for `~/data/Customer/customer-actions` (same exports). */
function summarise(): CustomerSummary[] {
  const byEmail = new Map<string, CustomerSummary & { names: Set<string> }>();
  for (const o of readDemo().orders) {
    const c = byEmail.get(o.customerEmail) ?? { email: o.customerEmail, orders: 0, totalPence: 0, lastDeliveryDate: '', recipients: 0, failed: 0, names: new Set<string>() };
    c.orders++;
    if (o.status !== 'REFUNDED') c.totalPence += o.totalPence;
    if (o.deliveryDate > c.lastDeliveryDate) c.lastDeliveryDate = o.deliveryDate;
    if (o.status === 'FAILED') c.failed++;
    c.names.add(o.recipientName);
    byEmail.set(o.customerEmail, c);
  }
  return [...byEmail.values()]
    .map(({ names, ...c }) => ({ ...c, recipients: names.size }))
    .sort((a, b) => b.lastDeliveryDate.localeCompare(a.lastDeliveryDate));
}

export const fetchCustomers = async (): Promise<CustomerSummary[]> => summarise();

export const fetchCustomer = async ({ data }: { data: { email: string } }) => {
  const summary = summarise().find((c) => c.email === data.email);
  return summary ? { summary, orders: listDemoOrders({ customerEmail: data.email }) } : null;
};

export const changeCustomerEmail = async ({ data }: { data: { from: string; to: string } }) => {
  const to = data.to.trim().toLowerCase();
  const moved = updateDemo((state) => {
    const mine = state.orders.filter((o) => o.customerEmail === data.from);
    for (const o of mine) o.customerEmail = to;
    return mine.length;
  });
  return { moved, email: to };
};

export const removeCustomer = async ({ data }: { data: { email: string } }) => {
  const deleted = deleteDemoOrders((o) => o.customerEmail === data.email);
  return { deleted, kept: listDemoOrders({ customerEmail: data.email }).length };
};
