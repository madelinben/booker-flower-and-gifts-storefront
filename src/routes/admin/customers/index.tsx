import { createFileRoute } from '@tanstack/react-router';
import { DataTable } from '~/components/DataTable/DataTable';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { CustomerLink } from '~/components/RecordLink/RecordLink';
import { fetchCustomers } from '~/data/Customer/customer-actions';
import type { CustomerSummary } from '~/data/Customer/customer-dal';
import { formatDay, pounds } from '~/features/format';

export const Route = createFileRoute('/admin/customers/')({
  head: () => ({ meta: [{ title: 'Customers | Booker Flowers & Gifts' }] }),
  loader: () => fetchCustomers(),
  component: Customers,
});

/** Who sends flowers: one row per customer email. New customers arrive with their first order. */
function Customers() {
  const customers = Route.useLoaderData();
  const repeat = customers.filter((c) => c.orders > 1).length;
  return (
    <section className="mt-6 space-y-4">
      <PageHeader title="Customers" />
      <p className="text-sm">{customers.length} customers · {repeat} ordered more than once. A customer is created by their first order.</p>
      <DataTable<CustomerSummary> caption="Customers" rows={customers} rowKey={(c) => c.email} empty="No customers yet. Add an order or import a CSV."
        columns={[
          { key: 'email', label: 'Customer', render: (c) => <CustomerLink email={c.email} /> },
          { key: 'orders', label: 'Orders', align: 'right', render: (c) => c.orders },
          { key: 'spent', label: 'Spent', align: 'right', render: (c) => pounds(c.totalPence) },
          { key: 'recipients', label: 'Recipients', align: 'right', render: (c) => c.recipients },
          { key: 'failed', label: 'Failed', align: 'right', render: (c) => c.failed },
          { key: 'last', label: 'Last Delivery', render: (c) => formatDay(c.lastDeliveryDate) },
        ]}
      />
    </section>
  );
}
