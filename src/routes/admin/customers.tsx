import { createFileRoute, Link } from '@tanstack/react-router';
import { fetchCustomers } from '~/data/Customer/customer-actions';
import { pounds } from '~/features/format';

export const Route = createFileRoute('/admin/customers')({
  head: () => ({ meta: [{ title: 'Customers | Booker Flowers & Gifts' }] }),
  loader: () => fetchCustomers(),
  component: Customers,
});

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Who sends flowers: one row per customer email, with repeat orders and problems at a glance. */
function Customers() {
  const customers = Route.useLoaderData();
  const repeat = customers.filter((c) => c.orders > 1).length;
  return (
    <section className="mt-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Customers</h1>
        <p className="text-sm">{customers.length} customers · {repeat} ordered more than once</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-2 border-foreground text-left text-sm">
          <thead className="border-b-2 border-foreground bg-foreground text-background">
            <tr><th className="p-2">Customer</th><th>Orders</th><th>Spent</th><th>Recipients</th><th>Last Delivery</th><th>Failed</th></tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.email} className="border-b-2 border-foreground">
                <td className="p-2 font-bold break-all">{c.email}{c.orders > 1 && <span className="ml-2 border-2 border-foreground bg-blush px-1 text-xs uppercase">Repeat</span>}</td>
                <td>{c.orders}</td>
                <td>{pounds(c.totalPence)}</td>
                <td>{c.recipients}</td>
                <td><Link to="/admin/orders" search={{ date: c.lastDeliveryDate }} className="underline">{DATE.format(new Date(`${c.lastDeliveryDate}T00:00:00Z`))}</Link></td>
                <td>{c.failed ? <span className="border-2 border-foreground bg-accent px-1 text-xs font-bold text-white">{c.failed} failed</span> : '0'}</td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td colSpan={6} className="p-6 text-center">No customers yet. Add an order or import a CSV and they appear here.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
