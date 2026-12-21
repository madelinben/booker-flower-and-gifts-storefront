import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { z } from 'zod';
import { DataTable } from '~/components/DataTable/DataTable';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { CustomerLink, OrderLink } from '~/components/RecordLink/RecordLink';
import { fetchOrderableVariants } from '~/data/Catalog/catalog-actions';
import { fetchOrders, readyDate } from '~/data/Order/order-actions';
import type { OrderSummary } from '~/data/Order/order-dal';
import { SLOT_LABEL } from '~/domain/delivery/delivery-rules';
import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from '~/domain/order/order-status';
import { pounds } from '~/features/format';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';
import { OrderForm } from '~/features/order-entry/OrderForm/OrderForm';
import { BUTTON, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';

const search = z.object({ date: z.string().optional(), status: z.enum(ORDER_STATUSES).optional() });
const isStatus = (v: string): v is OrderStatus => (ORDER_STATUSES as readonly string[]).includes(v);

export const Route = createFileRoute('/admin/orders/')({
  head: () => ({ meta: [{ title: 'Orders | Booker Flowers & Gifts' }] }),
  validateSearch: search,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => ({ orders: await fetchOrders({ data: deps }), variants: await fetchOrderableVariants() }),
  component: Orders,
});

function Orders() {
  const { orders, variants } = Route.useLoaderData();
  const { date, status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <section className="mt-6 space-y-4">
      <PageHeader title="Orders">
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className={adding ? BUTTON : PRIMARY}>{adding ? 'Close' : 'New Order'}</button>
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {adding && <OrderForm variants={variants} onDone={async (m) => { setMessage(m); setAdding(false); await router.invalidate(); }} />}
      <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
        <label className={LABEL} htmlFor="filter-date">Delivery Date
          <input id="filter-date" type="date" value={date ?? ''} onChange={(e) => void navigate({ search: { date: e.target.value || undefined, status } })} className={FIELD} />
        </label>
        <label className={LABEL} htmlFor="filter-status">Status
          <select id="filter-status" value={status ?? ''} onChange={(e) => void navigate({ search: { date, status: isStatus(e.target.value) ? e.target.value : undefined } })} className={FIELD}>
            <option value="">All</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
        </label>
        {date && <button type="button" className={`${BUTTON} col-span-2`} onClick={async () => { const { moved } = await readyDate({ data: { date } }); setMessage(`${moved} order(s) for ${date} marked ready for the van.`); await router.invalidate(); }}>Mark {date} Ready</button>}
      </div>
      <DataTable<OrderSummary> caption="Orders" rows={orders} rowKey={(o) => o.id} empty="No orders. Add one, import a CSV or change the filters."
        columns={[
          { key: 'ref', label: 'Order', render: (o) => <OrderLink id={o.id}><span translate="no">{o.externalRef}</span></OrderLink> },
          { key: 'date', label: 'Deliver', render: (o) => o.deliveryDate },
          { key: 'recipient', label: 'Recipient', render: (o) => o.recipientName },
          { key: 'customer', label: 'Customer', render: (o) => <CustomerLink email={o.customerEmail} /> },
          { key: 'postcode', label: 'Postcode', render: (o) => o.postcode },
          { key: 'slot', label: 'Slot', render: (o) => SLOT_LABEL[o.slot] },
          { key: 'total', label: 'Total', align: 'right', render: (o) => pounds(o.totalPence) },
          { key: 'status', label: 'Status', render: (o) => <StatusPill status={o.status} /> },
        ]}
      />
    </section>
  );
}
