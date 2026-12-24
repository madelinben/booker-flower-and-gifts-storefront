import { createFileRoute, notFound, useNavigate, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DataTable } from '~/components/DataTable/DataTable';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { CustomerLink } from '~/components/RecordLink/RecordLink';
import { fetchOrderableVariants } from '~/data/Catalog/catalog-actions';
import { changeOrderStatus, fetchOrder, removeOrder } from '~/data/Order/order-actions';
import type { OrderLine } from '~/data/Order/order-dal';
import { SLOT_FEE_PENCE, SLOT_LABEL } from '~/domain/delivery/delivery-rules';
import { canDeleteOrder, canEditOrder } from '~/domain/order/manual-order';
import { ORDER_STATUS_LABEL } from '~/domain/order/order-status';
import { nextStatuses } from '~/domain/order/order-transitions';
import { IS_DEMO } from '~/features/demo-mode/is-demo';
import { OrderOnVan } from '~/features/fleet-manage/OrderOnVan/OrderOnVan';
import { formatDay, formatStamp, pounds } from '~/features/format';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';
import { OrderForm } from '~/features/order-entry/OrderForm/OrderForm';
import { ALERT, BUTTON, DANGER, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/orders/$id')({
  loader: async ({ params }) => {
    const order = await fetchOrder({ data: { id: Number(params.id) } });
    if (!order) throw notFound();
    return { order, variants: await fetchOrderableVariants() };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `Order ${loaderData?.order.externalRef ?? ''} | Booker Flowers & Gifts` }] }),
  notFoundComponent: () => <p className="mt-6">This order no longer exists.</p>,
  component: OrderPage,
});

function OrderPage() {
  const { order, variants } = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const goods = order.lines.reduce((t, l) => t + l.quantity * l.unitPricePence, 0);

  async function move(to: (typeof order)['status']) {
    const { moved } = await changeOrderStatus({ data: { id: order.id, from: order.status, to } });
    setMessage(moved ? `Marked ${ORDER_STATUS_LABEL[to].toLowerCase()}.` : 'Someone else changed this order. Showing the latest.');
    await router.invalidate();
  }
  async function remove() {
    const res = await removeOrder({ data: { id: order.id } });
    if (res.error) setError(res.error);
    else await navigate({ to: '/admin/orders' });
  }

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={<span translate="no">{order.externalRef}</span>} back={{ to: '/admin/orders', label: 'Orders' }}>
        <StatusPill status={order.status} />
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {error && <p role="alert" className={ALERT}>{error}</p>}

      <DetailList items={[
        ['Recipient', <>{order.recipientName}{order.recipientPhone && <> · <a className="underline" href={`tel:${order.recipientPhone.replace(/\s/g, '')}`}>{order.recipientPhone}</a></>}</>],
        ['Customer', <CustomerLink email={order.customerEmail} />],
        ['Address', `${order.addressLine1}${order.addressLine2 ? `, ${order.addressLine2}` : ''}, ${order.city} ${order.postcode}`],
        ['Delivery', `${formatDay(order.deliveryDate)} · ${SLOT_LABEL[order.slot]}`],
        ['Gift Message', order.giftMessage ? `“${order.giftMessage}”` : 'None'],
        ['Source', `${order.source === 'csv' ? 'CSV import' : 'Staff entry'} · ${formatStamp(order.createdAt)}`],
        ['Van', IS_DEMO ? <OrderOnVan orderId={order.id} /> : 'Set when the van is loaded'],
        ['Map Position', order.lat === null ? 'Found when the van is loaded' : `${order.lat.toFixed(4)}, ${order.lng?.toFixed(4)}`],
      ]} />

      <section aria-labelledby="items-title" className="space-y-2">
        <h2 id="items-title" className="text-2xl uppercase">Items</h2>
        <DataTable<OrderLine & { n: number }> caption="Items" rows={order.lines.map((l, n) => ({ ...l, n }))} rowKey={(l) => l.n} empty="No items."
          columns={[
            { key: 'item', label: 'Item', render: (l) => l.productName },
            { key: 'qty', label: 'Qty', align: 'right', render: (l) => l.quantity },
            { key: 'each', label: 'Each', align: 'right', render: (l) => pounds(l.unitPricePence) },
            { key: 'total', label: 'Line Total', align: 'right', render: (l) => pounds(l.quantity * l.unitPricePence) },
          ]}
        />
        <dl className="ml-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 text-sm tabular-nums">
          <dt>Items</dt><dd className="text-right">{pounds(goods)}</dd>
          <dt>Delivery</dt><dd className="text-right">{pounds(SLOT_FEE_PENCE[order.slot])}</dd>
          <dt className="font-bold">Total</dt><dd className="text-right font-bold">{pounds(order.totalPence)}</dd>
        </dl>
      </section>

      <section aria-labelledby="status-title" className="space-y-2">
        <h2 id="status-title" className="text-2xl uppercase">Status</h2>
        {nextStatuses(order.status).length === 0 ? <p className="text-sm">Refunded orders are final.</p> : (
          <div className="flex flex-wrap gap-2">
            {nextStatuses(order.status).map((to) => <button key={to} type="button" className={to === 'REFUNDED' ? BUTTON : PRIMARY} onClick={() => void move(to)}>Mark {ORDER_STATUS_LABEL[to]}</button>)}
          </div>
        )}
      </section>

      <section aria-labelledby="change-title" className="space-y-3">
        <h2 id="change-title" className="text-2xl uppercase">Change Or Delete</h2>
        {canEditOrder(order.status)
          ? <button type="button" className={editing ? BUTTON : PRIMARY} aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close Edit' : 'Edit Order'}</button>
          : <p className="text-sm">This order has left on a van, so its details are locked.</p>}
        {editing && <OrderForm variants={variants} initial={order} editing={{ id: order.id, lines: order.lines }} onDone={async (m) => { setEditing(false); setMessage(m); await router.invalidate(); }} />}
        {canDeleteOrder(order.status)
          ? <ConfirmButton label="Delete Order" consequence={`${order.externalRef} and its items are deleted for good, and it is taken off any van. Use Refunded instead to keep a record.`} onConfirm={() => void remove()} className={DANGER} />
          : <p className="text-sm">On the road: finish the delivery before deleting.</p>}
      </section>
    </section>
  );
}
