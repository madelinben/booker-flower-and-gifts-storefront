import { OrderLink } from '~/components/RecordLink/RecordLink';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { fetchDashboard, readyDate } from '~/data/Order/order-actions';
import type { DaySummary } from '~/domain/order/order-dashboard';
import { ORDER_STATUS_LABEL, type OrderStatus } from '~/domain/order/order-status';
import { pounds } from '~/features/format';
import { ORDER_STATUS_TONE } from '~/features/order-dashboard/order-status-tone';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';

export const Route = createFileRoute('/admin/')({ loader: () => fetchDashboard(), component: Dashboard });

/** The day's flow, left to right: what the shop has to make, what the van takes, what is done. */
const FLOW: readonly OrderStatus[] = ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'];

function Dashboard() {
  const { today, tomorrow, routesToday, failed } = Route.useLoaderData();
  const router = useRouter();
  const toMake = today.counts.PAID + today.counts.PREPARING;

  return (
    <section className="mt-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl break-words text-foreground sm:text-5xl">Today · {today.date}</h1>
        <p className="text-sm">{today.orders} orders · {pounds(today.revenuePence)}</p>
      </div>

      <ul aria-label="Today's orders by status" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {FLOW.map((status) => <StatusBlock key={status} status={status} count={today.counts[status]} date={today.date} />)}
      </ul>

      <div className="grid gap-3 md:grid-cols-3">
        <Panel title="Next up">
          <ul className="space-y-2 text-sm">
            {toMake > 0 && <li><Link to="/admin/orders" search={{ date: today.date }} className="underline">{toMake} to make</Link> before the van leaves.</li>}
            {today.counts.READY > 0 && <li><Link to="/driver" className="underline">{today.counts.READY} ready for the van</Link>. Load it in the driver portal.</li>}
            {failed.length > 0 && <li className="font-bold text-accent">{failed.length} failed {failed.length === 1 ? 'delivery needs' : 'deliveries need'} a retry or refund.</li>}
            {toMake + today.counts.READY + failed.length === 0 && <li>Nothing waiting. Kettle on.</li>}
          </ul>
          {toMake > 0 && (
            <button onClick={async () => { await readyDate({ data: { date: today.date } }); await router.invalidate(); }} className="mt-4 min-h-11 w-full border-2 border-foreground bg-primary px-4 text-sm font-bold text-primary-foreground uppercase">
              Mark all of today ready
            </button>
          )}
        </Panel>
        <Panel title="Slots today">
          <Figure label="Guaranteed morning" value={today.morning} />
          <Figure label="Same day" value={today.sameDay} />
          <Figure label="Routes planned" value={routesToday} />
        </Panel>
        <Panel title={`Tomorrow · ${tomorrow.date}`}>
          <TomorrowFigures day={tomorrow} />
          <Link to="/admin/orders" search={{ date: tomorrow.date }} className="mt-3 inline-block min-h-10 content-center text-sm underline">See tomorrow’s orders</Link>
        </Panel>
      </div>

      {failed.length > 0 && (
        <Panel title="Failed deliveries">
          <ul className="divide-y-2 divide-foreground">
            {failed.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words"><OrderLink id={o.id}><strong translate="no">{o.externalRef}</strong></OrderLink> · {o.recipientName} · {o.postcode} · {o.deliveryDate}</span>
                <StatusPill status={o.status} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </section>
  );
}

function StatusBlock({ status, count, date }: { status: OrderStatus; count: number; date: string }) {
  return (
    <li>
      <Link to="/admin/orders" search={{ date, status }} className={`block border-2 border-foreground p-4 ${ORDER_STATUS_TONE[status]}`}>
        <span className="block font-display text-5xl leading-none font-extrabold">{count}</span>
        <span className="mt-2 block text-xs font-bold tracking-wide uppercase">{ORDER_STATUS_LABEL[status]}</span>
      </Link>
    </li>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-2 border-foreground bg-background p-5">
      <h2 className="mb-3 text-xl uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return <p className="flex items-baseline justify-between border-b-2 border-border py-1 text-sm">{label}<span className="font-display text-2xl font-extrabold">{value}</span></p>;
}

function TomorrowFigures({ day }: { day: DaySummary }) {
  return (
    <>
      <Figure label="Orders" value={day.orders} />
      <Figure label="Still to make" value={day.counts.PAID + day.counts.PREPARING} />
      <p className="flex items-baseline justify-between py-1 text-sm">Value<span className="font-display text-2xl font-extrabold">{pounds(day.revenuePence)}</span></p>
    </>
  );
}
