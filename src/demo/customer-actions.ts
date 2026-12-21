import type { CustomerSummary } from '~/data/Customer/customer-dal';
import { readDemo } from '~/demo/demo-store';

/** Demo build replacement for `~/data/Customer/customer-actions` (same exports). */
export const fetchCustomers = async (): Promise<CustomerSummary[]> => {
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
};
