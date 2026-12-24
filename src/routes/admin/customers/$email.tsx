import { createFileRoute, notFound, useNavigate, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DataTable } from '~/components/DataTable/DataTable';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { OrderLink } from '~/components/RecordLink/RecordLink';
import { fetchOrderableVariants } from '~/data/Catalog/catalog-actions';
import { changeCustomerEmail, fetchCustomer, removeCustomer } from '~/data/Customer/customer-actions';
import type { OrderSummary } from '~/data/Order/order-dal';
import { formatDay, pounds } from '~/features/format';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';
import { OrderForm } from '~/features/order-entry/OrderForm/OrderForm';
import { ALERT, BUTTON, DANGER, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/customers/$email')({
  loader: async ({ params }) => {
    const customer = await fetchCustomer({ data: { email: params.email } });
    if (!customer) throw notFound();
    return { ...customer, variants: await fetchOrderableVariants() };
  },
  head: ({ params }) => ({ meta: [{ title: `${params.email} | Booker Flowers & Gifts` }] }),
  notFoundComponent: () => <p className="mt-6">No orders for this customer.</p>,
  component: CustomerPage,
});

/** A customer is everything ordered under one email. Changing the email moves every order; deleting erases them. */
function CustomerPage() {
  const { summary, orders, variants } = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const latest = orders[0];

  async function rename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const to = String(new FormData(e.currentTarget).get('email'));
    const res = await changeCustomerEmail({ data: { from: summary.email, to } });
    await navigate({ to: '/admin/customers/$email', params: { email: res.email } });
  }
  async function erase() {
    const { deleted, kept } = await removeCustomer({ data: { email: summary.email } });
    if (kept) { setError(`${deleted} order(s) deleted. ${kept} on the road were kept; delete them after delivery.`); await router.invalidate(); }
    else await navigate({ to: '/admin/customers' });
  }

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={<span className="break-all">{summary.email}</span>} back={{ to: '/admin/customers', label: 'Customers' }}>
        <button type="button" className={adding ? BUTTON : PRIMARY} aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'New Order For Them'}</button>
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {error && <p role="alert" className={ALERT}>{error}</p>}
      {adding && <OrderForm variants={variants} initial={{ customerEmail: summary.email }} onDone={async (m) => { setAdding(false); setMessage(m); await router.invalidate(); }} />}

      <DetailList items={[
        ['Orders', summary.orders],
        ['Spent (Excluding Refunds)', pounds(summary.totalPence)],
        ['Recipients', summary.recipients],
        ['Failed Deliveries', summary.failed],
        ['Last Delivery', formatDay(summary.lastDeliveryDate)],
        ['Last Sent To', latest ? `${latest.recipientName}, ${latest.postcode}` : 'None'],
      ]} />

      <section aria-labelledby="orders-title" className="space-y-2">
        <h2 id="orders-title" className="text-2xl uppercase">Orders</h2>
        <DataTable<OrderSummary> caption={`Orders from ${summary.email}`} rows={orders} rowKey={(o) => o.id} empty="No orders."
          columns={[
            { key: 'ref', label: 'Order', render: (o) => <OrderLink id={o.id}><span translate="no">{o.externalRef}</span></OrderLink> },
            { key: 'date', label: 'Deliver', render: (o) => o.deliveryDate },
            { key: 'recipient', label: 'Recipient', render: (o) => o.recipientName },
            { key: 'total', label: 'Total', align: 'right', render: (o) => pounds(o.totalPence) },
            { key: 'status', label: 'Status', render: (o) => <StatusPill status={o.status} /> },
          ]}
        />
      </section>

      <section aria-labelledby="change-title" className="space-y-3">
        <h2 id="change-title" className="text-2xl uppercase">Change Or Delete</h2>
        <button type="button" className={renaming ? BUTTON : PRIMARY} aria-expanded={renaming} onClick={() => setRenaming(!renaming)}>{renaming ? 'Close' : 'Change Email'}</button>
        {renaming && (
          <form onSubmit={rename} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-[1fr_auto] sm:items-end" aria-label="Change customer email">
            <label className={LABEL} htmlFor="customer-email">New Email<input id="customer-email" name="email" type="email" required defaultValue={summary.email} className={FIELD} /></label>
            <button className={PRIMARY}>Move All Orders</button>
            <p className="text-xs sm:col-span-2">Every order moves to the new email. If that customer already exists, the two are merged.</p>
          </form>
        )}
        <ConfirmButton label="Delete Customer" consequence={`All ${summary.orders} order(s) from ${summary.email} are deleted for good (right to erasure). Orders on the road right now are kept.`} onConfirm={() => void erase()} className={DANGER} />
      </section>
    </section>
  );
}
